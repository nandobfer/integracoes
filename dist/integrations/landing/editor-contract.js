import { z } from "zod";
import { landingOpsSchema } from "./document/ops.js";
/**
 * Contrato do editor da Landing Page (módulo PURO): capacidades, rascunho no servidor, eventos de tempo real e os
 * corpos das rotas. Os schemas de escrita são estritos e sem `.default()`.
 */
/** Canal de presença do editor: só quem edita o rascunho. Eventos do servidor e client events (cursor e seleção). */
export const LANDING_EDITOR_CHANNEL = "presence-integration-landing-editor";
export const LANDING_EDITOR_EVENTS = {
    /** Rascunho alterado: `{ revisao, clientId, por, porNome, blocos, secoes }`. */
    patched: "landing-draft-patched",
    /** Rascunho trocado inteiro (descartado ou restaurado): `{ revisao, motivo, por, porNome }`. */
    reset: "landing-draft-reset",
    /** Versão publicada a partir do rascunho: `{ versao, por, porNome }`. */
    published: "landing-draft-published",
    /** Travas mudaram: `{ blocos }`. */
    locks: "landing-locks-changed",
    /** Proposta ou conversa de IA mudou: `{ id, tipo, status }`. */
    ai: "landing-ai-changed",
};
/** Client events (sem gravação; o formato é conferido ao receber). */
export const LANDING_CLIENT_EVENTS = { cursor: "client-cursor", selection: "client-selection" };
export const LANDING_NO_ABILITIES = { ver: false, editar: false, ia: false, publicar: false };
export const LANDING_ABILITY_MESSAGES = {
    ver: "Você não tem permissão para ver a página de apresentação.",
    editar: "Você não tem permissão para editar o rascunho da página de apresentação.",
    ia: "Você não tem permissão para usar os agentes de IA da página de apresentação.",
    publicar: "Você não tem permissão para publicar nem descartar o rascunho.",
};
export const LANDING_HISTORY_ACTIONS = ["editar", "estrutura", "restaurar", "descartar", "ia", "publicar"];
export const LANDING_CLIENT_ID_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;
export const landingDraftPatchSchema = z.strictObject({
    revisao: z.number({ error: "Revisão inválida" }).int().min(0),
    clientId: z.string({ error: "Sessão do editor inválida" }).regex(LANDING_CLIENT_ID_PATTERN, "Sessão do editor inválida"),
    ops: landingOpsSchema,
    /** Fim de uma edição (Enter, saída do campo, ação de estrutura): entra no histórico e na auditoria. */
    confirmar: z.boolean({ error: "Informe se a edição terminou" }),
});
export const landingDraftCssSchema = z.strictObject({ documento: z.unknown() });
export const landingRestoreSchema = z.strictObject({ versao: z.number({ error: "Versão inválida" }).int().min(1, "Versão inválida") });
export const LANDING_PUBLISH_NOTES_MAX = 500;
export const landingEditorPublishSchema = z.strictObject({
    revisao: z.number({ error: "Revisão inválida" }).int().min(0),
    notas: z.string({ error: "Resumo inválido" }).trim().max(LANDING_PUBLISH_NOTES_MAX, `Use no máximo ${LANDING_PUBLISH_NOTES_MAX} caracteres`),
});
export const LANDING_DRAFT_CHANGED_MESSAGE = "O rascunho mudou enquanto você revisava. Confira a prévia e publique de novo.";
export const LANDING_CSS_FAILED_MESSAGE = "Não foi possível gerar o estilo da página. Revise as classes dos slots e tente de novo.";
