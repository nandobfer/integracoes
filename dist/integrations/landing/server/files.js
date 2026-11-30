import { randomUUID } from "node:crypto";
import { DomainError } from "../../../server/services.js";
const MB = 1024 * 1024;
export const LANDING_IMAGE_TYPES = {
    "image/png": { max: 10 * MB, label: "PNG" },
    "image/jpeg": { max: 10 * MB, label: "JPEG" },
    "image/webp": { max: 10 * MB, label: "WebP" },
    "image/gif": { max: 10 * MB, label: "GIF" },
};
export const LANDING_ATTACHMENT_TYPES = {
    ...LANDING_IMAGE_TYPES,
    "application/pdf": { max: 20 * MB, label: "PDF" },
    "text/plain": { max: 1 * MB, label: "TXT" },
    "text/markdown": { max: 1 * MB, label: "Markdown" },
    "text/csv": { max: 1 * MB, label: "CSV" },
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { max: 20 * MB, label: "DOCX", convert: true },
    "application/vnd.oasis.opendocument.text": { max: 20 * MB, label: "ODT", convert: true },
};
const BY_EXTENSION = { md: "text/markdown", markdown: "text/markdown", csv: "text/csv", txt: "text/plain", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", odt: "application/vnd.oasis.opendocument.text" };
/** Tipo efetivo (o navegador às vezes manda vazio ou genérico para .md, .csv e .docx). */
export function landingFileType(name, declared) {
    const ext = name.toLowerCase().split(".").pop() ?? "";
    if (!declared || declared === "application/octet-stream" || (BY_EXTENSION[ext] && declared !== BY_EXTENSION[ext] && declared.startsWith("application/")))
        return BY_EXTENSION[ext] ?? declared;
    return declared;
}
/** Motivo da recusa (ou `null`): tipo não aceito ou tamanho acima do limite. */
export function landingFileRefusal(purpose, type, size) {
    const table = purpose === "imagem" ? LANDING_IMAGE_TYPES : LANDING_ATTACHMENT_TYPES;
    const accepted = table[type];
    if (!accepted)
        return purpose === "imagem" ? "Envie uma imagem PNG, JPEG, WebP ou GIF." : "Tipo de arquivo não suportado. Envie imagem (PNG, JPEG, WebP, GIF), PDF, TXT, Markdown, CSV, DOCX ou ODT.";
    if (size <= 0)
        return "O arquivo está vazio.";
    if (size > accepted.max)
        return `${accepted.label} pode ter no máximo ${Math.round(accepted.max / MB)} MB.`;
    return null;
}
/** Caminho público de uma imagem enviada (rota do app). */
export const landingImageUrl = (id) => `/api/landing/imagens/${id}`;
/** Envia um arquivo do editor. Valida antes de gravar; DOCX/ODT também guardam o PDF convertido. */
export async function uploadLandingFile(deps, input, actor) {
    const store = deps.editor.files;
    if (!store)
        throw new DomainError(501, "O envio de arquivos do editor não está configurado.", "FILES_DISABLED");
    const nome = input.file.name.slice(0, 200) || "arquivo";
    const tipo = landingFileType(nome, input.file.type);
    const refusal = landingFileRefusal(input.finalidade, tipo, input.file.size);
    if (refusal)
        throw new DomainError(400, refusal, "FILE_REFUSED");
    const convert = LANDING_ATTACHMENT_TYPES[tipo]?.convert === true;
    if (convert && !store.convertToPdf)
        throw new DomainError(400, "DOCX e ODT precisam da conversão para PDF (Gotenberg), que não está configurada.", "FILE_REFUSED");
    const body = Buffer.from(await input.file.arrayBuffer());
    let pdf = null;
    if (convert) {
        try {
            pdf = await store.convertToPdf(body, nome);
        }
        catch {
            throw new DomainError(422, "Não foi possível converter o documento para PDF. Tente enviar em PDF.", "FILE_CONVERSION");
        }
    }
    const id = randomUUID().replace(/-/g, "");
    const folder = input.finalidade === "imagem" ? "landing/imagens" : "landing/anexos";
    const chave = `${folder}/${id}`;
    await store.put(chave, body, tipo);
    if (pdf)
        await store.put(`${chave}.pdf`, pdf, "application/pdf");
    await store.save({ id, finalidade: input.finalidade, nome, tipo, tamanho: input.file.size, chave, enviadoPor: actor.id, enviadoEm: new Date(), chavePdf: pdf ? `${chave}.pdf` : null });
    return { id, nome, tipo, tamanho: input.file.size, url: input.finalidade === "imagem" ? landingImageUrl(id) : null };
}
