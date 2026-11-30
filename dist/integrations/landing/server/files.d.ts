import type { IntegrationsActor } from "../../../server/runtime";
import type { LandingEditorDeps } from "./editor";
/**
 * Arquivos do editor da Landing Page (SOMENTE servidor): imagens dos blocos (servidas na rota pública do app,
 * `/api/landing/imagens/<id>`) e anexos dos pedidos à IA. O conteúdo vai para o armazenamento do app (S3) e o registro
 * para `landing_files`. Tipo ou tamanho fora do permitido é recusado ANTES de gravar qualquer coisa.
 */
export type LandingFilePurpose = "imagem" | "anexo";
export interface StoredLandingFile {
    id: string;
    finalidade: LandingFilePurpose;
    nome: string;
    tipo: string;
    tamanho: number;
    chave: string;
    enviadoPor: string;
    enviadoEm: Date;
    /** PDF gerado a partir de DOCX/ODT (anexos), para o modelo ler. */
    chavePdf?: string | null;
}
export interface LandingFileStore {
    /** Conteúdo (S3 do app). */
    put(key: string, body: Buffer, contentType: string): Promise<void>;
    get(key: string): Promise<{
        body: Buffer;
        contentType?: string;
    }>;
    /** Registros. */
    save(record: StoredLandingFile): Promise<void>;
    find(id: string): Promise<StoredLandingFile | null>;
    /** DOCX/ODT → PDF (Gotenberg do app). Sem ele, esses tipos são recusados. */
    convertToPdf?(body: Buffer, filename: string): Promise<Buffer>;
}
interface Accepted {
    max: number;
    label: string;
    convert?: boolean;
}
export declare const LANDING_IMAGE_TYPES: Record<string, Accepted>;
export declare const LANDING_ATTACHMENT_TYPES: Record<string, Accepted>;
/** Tipo efetivo (o navegador às vezes manda vazio ou genérico para .md, .csv e .docx). */
export declare function landingFileType(name: string, declared: string): string;
/** Motivo da recusa (ou `null`): tipo não aceito ou tamanho acima do limite. */
export declare function landingFileRefusal(purpose: LandingFilePurpose, type: string, size: number): string | null;
/** Caminho público de uma imagem enviada (rota do app). */
export declare const landingImageUrl: (id: string) => string;
/** Envia um arquivo do editor. Valida antes de gravar; DOCX/ODT também guardam o PDF convertido. */
export declare function uploadLandingFile(deps: LandingEditorDeps, input: {
    file: File;
    finalidade: LandingFilePurpose;
}, actor: IntegrationsActor): Promise<{
    id: string;
    nome: string;
    tipo: string;
    tamanho: number;
    url: string | null;
}>;
export {};
