import { LANDING_SLOT_TYPE } from "./definition.js";
/** Blocos que uma seção aceita. */
export function blockAllowedIn(model, sectionType, blockType) {
    const section = model.secoes[sectionType];
    const block = model.blocos[blockType];
    if (!section || !block)
        return false;
    if (block.secoes && !block.secoes.includes(sectionType))
        return false;
    if (section.blocos)
        return section.blocos.includes(blockType);
    return Boolean(block.secoes) || Boolean(block.novo);
}
function collectItemIds(value, into) {
    if (Array.isArray(value)) {
        for (const item of value) {
            if (item && typeof item === "object" && typeof item.id === "string")
                into.push(item.id);
            collectItemIds(item, into);
        }
    }
    else if (value && typeof value === "object") {
        for (const child of Object.values(value))
            collectItemIds(child, into);
    }
}
export function landingDocumentProblems(model, doc) {
    const problems = [];
    const sectionIds = new Set();
    const blockIds = new Set();
    const count = new Map();
    if (doc.secoes.length > model.limites.secoes)
        problems.push({ path: ["secoes"], message: `Use no máximo ${model.limites.secoes} seções` });
    doc.secoes.forEach((section, index) => {
        const type = model.secoes[section.tipo];
        if (sectionIds.has(section.id))
            problems.push({ path: ["secoes", index, "id"], message: "Seção repetida" });
        sectionIds.add(section.id);
        count.set(section.tipo, (count.get(section.tipo) ?? 0) + 1);
        if (!type)
            return;
        if (type.obrigatoria && !section.visivel)
            problems.push({ path: ["secoes", index, "visivel"], message: `A seção "${type.label}" não pode ser escondida` });
        if (type.posicao === "primeira" && index !== 0)
            problems.push({ path: ["secoes", index], message: `A seção "${type.label}" fica sempre no começo da página` });
        if (type.posicao === "ultima" && index !== doc.secoes.length - 1)
            problems.push({ path: ["secoes", index], message: `A seção "${type.label}" fica sempre no fim da página` });
        if (type.menu && section.visivel && !section.rotuloMenu)
            problems.push({ path: ["secoes", index, "rotuloMenu"], message: `Informe o nome da seção "${type.label}" no menu` });
        if (section.blocos.length > model.limites.blocosPorSecao)
            problems.push({ path: ["secoes", index, "blocos"], message: `Use no máximo ${model.limites.blocosPorSecao} blocos por seção` });
        section.blocos.forEach((block, blockIndex) => {
            if (blockIds.has(block.id))
                problems.push({ path: ["secoes", index, "blocos", blockIndex, "id"], message: "Bloco repetido" });
            blockIds.add(block.id);
            if (!blockAllowedIn(model, section.tipo, block.tipo)) {
                const label = model.blocos[block.tipo]?.label ?? block.tipo;
                problems.push({ path: ["secoes", index, "blocos", blockIndex, "tipo"], message: `O bloco "${label}" não cabe na seção "${type.label}"` });
            }
            const itemIds = [];
            collectItemIds(block.conteudo, itemIds);
            if (new Set(itemIds).size !== itemIds.length)
                problems.push({ path: ["secoes", index, "blocos", blockIndex, "conteudo"], message: "Item repetido na lista" });
        });
    });
    for (const type of Object.values(model.secoes)) {
        const n = count.get(type.tipo) ?? 0;
        if (type.obrigatoria && n === 0)
            problems.push({ path: ["secoes"], message: `A seção "${type.label}" é obrigatória` });
        if ((type.unica || type.obrigatoria || type.posicao) && n > 1)
            problems.push({ path: ["secoes"], message: `A seção "${type.label}" só pode aparecer uma vez` });
    }
    return problems;
}
/** Avisos que não impedem publicar (ex.: sem nenhum botão de sessão a página fica sem acesso ao login). */
export function landingDocumentWarnings(model, doc) {
    const warnings = [];
    if (Object.values(model.blocos).some((block) => block.sessao) && countSessionBlocks(model, doc) === 0)
        warnings.push(LANDING_NO_SESSION_WARNING);
    return warnings;
}
export const LANDING_NO_SESSION_WARNING = "A página fica sem nenhum botão de sessão: quem visita não terá acesso ao login.";
export function countSessionBlocks(model, doc) {
    return doc.secoes.filter((section) => section.visivel).reduce((total, section) => total + section.blocos.filter((block) => model.blocos[block.tipo]?.sessao).length, 0);
}
export function findBlock(doc, blockId) {
    for (let sectionIndex = 0; sectionIndex < doc.secoes.length; sectionIndex++) {
        const section = doc.secoes[sectionIndex];
        const blockIndex = section.blocos.findIndex((block) => block.id === blockId);
        if (blockIndex >= 0)
            return { section, sectionIndex, block: section.blocos[blockIndex], blockIndex };
    }
    return null;
}
export function findSection(doc, sectionId) {
    const index = doc.secoes.findIndex((section) => section.id === sectionId);
    return index >= 0 ? { section: doc.secoes[index], index } : null;
}
/** Seção removível? (obrigatórias não). */
export function sectionRemovable(model, section) {
    return !model.secoes[section.tipo]?.obrigatoria;
}
/** Seção que pode mudar de lugar? (as de posição fixa não). */
export function sectionMovable(model, section) {
    return !model.secoes[section.tipo]?.posicao;
}
export const isSlotBlock = (block) => block.tipo === LANDING_SLOT_TYPE;
/** Rótulo curto do elemento (contorno, menu, travas): "Título · Início". */
export function blockLabel(model, doc, blockId) {
    const location = findBlock(doc, blockId);
    if (!location)
        return "Elemento";
    const type = model.blocos[location.block.tipo];
    const name = location.block.tipo === LANDING_SLOT_TYPE ? `Slot "${String(location.block.conteudo.nome ?? "")}"` : (type?.label ?? location.block.tipo);
    return `${name} · ${sectionLabel(model, location.section)}`;
}
export function sectionLabel(model, section) {
    return section.rotuloMenu || model.secoes[section.tipo]?.label || "Seção";
}
