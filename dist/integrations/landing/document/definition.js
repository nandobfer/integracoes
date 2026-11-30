/**
 * Documento da Landing Page por blocos (`schemaVersion: 2`, módulo PURO). A página é uma lista de SEÇÕES (topo, início,
 * recursos... e seções livres), cada uma com BLOCOS (título, texto, cartões, slot de código...). O que cada tipo de
 * seção e de bloco aceita vem do KIT do app (`defineLandingModel`); a biblioteca conhece só a forma genérica.
 */
export const LANDING_SCHEMA_VERSION = 2;
/** De onde veio o bloco: do conteúdo de fábrica, de uma pessoa ou de um agente de IA (este fica protegido). */
export const LANDING_BLOCK_ORIGINS = ["fabrica", "pessoa", "ia"];
/** Ícone do bloco na biblioteca (nomes do lucide-react mapeados no editor). */
export const LANDING_LIBRARY_ICONS = ["heading", "text", "image", "list", "cards", "quote", "separator", "highlight", "button", "session", "code", "logo", "menu", "theme", "links", "sparkles"];
export function defineLandingModel(model) {
    for (const [key, section] of Object.entries(model.secoes))
        if (key !== section.tipo)
            throw new Error(`Seção do kit com chave diferente do tipo: ${key}`);
    for (const [key, block] of Object.entries(model.blocos))
        if (key !== block.tipo)
            throw new Error(`Bloco do kit com chave diferente do tipo: ${key}`);
    return model;
}
export const LANDING_SLOT_TYPE = "slot";
export const LANDING_FREE_SECTION_TYPE = "livre";
