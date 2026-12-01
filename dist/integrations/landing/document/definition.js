/**
 * Documento da Landing Page por blocos (`schemaVersion: 2`, módulo PURO). A página é uma lista de SEÇÕES (topo, início,
 * recursos... e seções livres), cada uma com BLOCOS (título, texto, cartões, slot de código...). O que cada tipo de
 * seção e de bloco aceita vem do KIT do app (`defineLandingModel`); a biblioteca conhece só a forma genérica.
 */
export const LANDING_SCHEMA_VERSION = 2;
/** De onde veio o bloco: do conteúdo de fábrica, de uma pessoa ou de um agente de IA (este fica protegido). */
export const LANDING_BLOCK_ORIGINS = ["fabrica", "pessoa", "ia"];
// ── Movimento (opcional: só existe quando o kit declara `movimentos`) ─────────
/** Valor que desliga um efeito (entrada, interação ou laço). */
export const LANDING_MOTION_NONE = "nenhuma";
export const LANDING_SECTION_TRIGGERS = ["ao-carregar", "ao-entrar-na-tela"];
export const LANDING_SECTION_TRIGGER_LABELS = { "ao-carregar": "Ao carregar a página", "ao-entrar-na-tela": "Ao entrar na tela" };
export const LANDING_SECTION_SEQUENCES = ["escalonada", "juntos", "nenhuma"];
export const LANDING_SECTION_SEQUENCE_LABELS = { escalonada: "Um depois do outro", juntos: "Todos juntos", nenhuma: "Sem entrada" };
export const LANDING_PAGE_MOTION_FIELDS = ["ativo", "rolagemSuave"];
export const LANDING_SECTION_MOTION_FIELDS = ["gatilho", "sequencia", "intervalo", "detalhes"];
export const LANDING_BLOCK_MOTION_FIELDS = ["entrada", "duracao", "atraso", "detalhes", "interacao", "laco"];
export const emptyPageMotion = () => ({ ativo: null, rolagemSuave: null });
export const emptySectionMotion = () => ({ gatilho: null, sequencia: null, intervalo: null, detalhes: null });
export const emptyBlockMotion = () => ({ entrada: null, duracao: null, atraso: null, detalhes: null, interacao: null, laco: null });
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
