import { hasRuntime, runtime } from "../../../server/runtime.js";
import { DomainError, recordAudit } from "../../../server/services.js";
import { moduleLogger } from "../../shared/module-log.js";
import { diffLandingDocuments, formatLandingDiff, hasLandingChanges } from "../document/diff.js";
import { LANDING_SLOT_TYPE } from "../document/definition.js";
import { applyLandingOps, isStructuralOp, LandingOpError, readLandingPath } from "../document/ops.js";
import { findBlock, findSection, landingDocumentWarnings } from "../document/rules.js";
import { firstIssueMessage, landingDocumentSchemas } from "../document/schema.js";
import { LANDING_ABILITY_MESSAGES, LANDING_EDITOR_CHANNEL, LANDING_EDITOR_EVENTS, LANDING_RESET_CHANGED_MESSAGE, } from "../editor-contract.js";
import { describeLandingOps } from "./history.js";
import { sanitizeSlotHtml, slotRefusalMessage } from "./sanitize.js";
export const LANDING_HISTORY_MAX = 200;
const CAS_ATTEMPTS = 4;
const log = (deps) => moduleLogger({ module: "landing" }, deps.logger);
export async function requireAbility(deps, request, actor, ability) {
    const abilities = await deps.editor.abilities(request, actor);
    if (!abilities[ability])
        throw new DomainError(403, LANDING_ABILITY_MESSAGES[ability], "FORBIDDEN");
    return abilities;
}
export async function publishEditorEvent(deps, event, payload) {
    try {
        if (hasRuntime())
            await runtime().realtime?.trigger(LANDING_EDITOR_CHANNEL, event, payload);
    }
    catch (error) {
        log(deps).warn({ err: error, event }, "[landing] Falha ao avisar o editor em tempo real");
    }
}
/** Documento gravado → documento atual (migrado e validado); inválido vira o conteúdo de fábrica, com aviso. */
export function readStoredDocument(deps, stored) {
    const parsed = landingDocumentSchemas(deps.editor.model).storedDocument.safeParse(stored);
    if (parsed.success)
        return parsed.data;
    log(deps).warn({ issues: parsed.error.issues.length }, "[landing] Rascunho gravado inválido; usando o conteúdo de fábrica");
    return structuredClone(deps.editor.model.fabrica);
}
async function ensureDraft(deps, actorId) {
    const existing = await deps.editor.drafts.get();
    if (existing)
        return existing;
    const current = await deps.current();
    const record = { documento: current.documento, revisao: 0, baseVersao: current.versao, atualizadoEm: new Date(), atualizadoPor: actorId, historico: [] };
    if (await deps.editor.drafts.create(record))
        return record;
    const created = await deps.editor.drafts.get();
    if (!created)
        throw new Error("Rascunho não encontrado depois de criado");
    return created;
}
export async function toDraftDto(deps, record) {
    const names = await deps.names(record.historico.map((entry) => entry.por));
    return {
        documento: readStoredDocument(deps, record.documento),
        revisao: record.revisao,
        baseVersao: record.baseVersao,
        atualizadoEm: new Date(record.atualizadoEm).toISOString(),
        historico: [...record.historico].reverse().map((entry) => ({ em: new Date(entry.em).toISOString(), por: entry.por, porNome: names.get(entry.por) ?? null, acao: entry.acao, descricao: entry.descricao, pedido: entry.pedido ?? null })),
    };
}
export async function getLandingDraft(deps, actorId) {
    return toDraftDto(deps, await ensureDraft(deps, actorId));
}
/** Valida o documento resultante (regras + schema + slots). Lança 422 com a mensagem para a pessoa. */
export function validateDraftDocument(model, next, changedSlots = []) {
    const parsed = landingDocumentSchemas(model).document.safeParse(next);
    if (!parsed.success)
        throw new DomainError(422, firstIssueMessage(parsed.error), "VALIDATION_ERROR", parsed.error.issues.slice(0, 10));
    for (const blockId of changedSlots) {
        const found = findBlock(parsed.data, blockId);
        if (!found || found.block.tipo !== LANDING_SLOT_TYPE)
            continue;
        const message = slotRefusalMessage(sanitizeSlotHtml(String(found.block.conteudo.html ?? "")));
        if (message)
            throw new DomainError(422, message, "SLOT_REFUSED");
    }
    return parsed.data;
}
/** Slots cujo código muda num lote (só esses passam pelo sanitizador na gravação; a publicação confere todos). */
function changedSlotIds(before, after, ops) {
    const ids = new Set();
    for (const op of ops) {
        const id = op.op === "set-field" ? op.bloco : op.op === "insert-block" || op.op === "replace-block" ? String(op.bloco.id) : op.op === "insert-section" ? null : null;
        if (id)
            ids.add(id);
        if (op.op === "insert-section")
            for (const block of (op.secao.blocos ?? []))
                ids.add(String(block.id));
    }
    return [...ids].filter((id) => findBlock(after, id)?.block.tipo === LANDING_SLOT_TYPE && JSON.stringify(findBlock(before, id)?.block.conteudo) !== JSON.stringify(findBlock(after, id)?.block.conteudo));
}
/** Antes/depois de um campo para a auditoria (texto curto; nunca o documento inteiro). */
function auditField(doc, op) {
    if (op.op === "set-motion") {
        const holder = op.alvo === "pagina" ? doc.movimento : op.alvo === "secao" ? findSection(doc, op.id ?? "")?.section.movimento : findBlock(doc, op.id ?? "")?.block.movimento;
        return holder?.[op.campo] ?? null;
    }
    if (op.op !== "set-field")
        return undefined;
    const found = findBlock(doc, op.bloco);
    if (!found)
        return null;
    try {
        const value = readLandingPath(found.block.conteudo, op.campo);
        return typeof value === "string" ? value.slice(0, 500) : value;
    }
    catch {
        return null;
    }
}
/**
 * Aplica as operações no rascunho gravado e grava. Ordem: permissão (quem chama) → operações → regras e schema →
 * slots → guarda (travas) → gravação → histórico/auditoria → evento. Nada é gravado nem publicado antes das guardas.
 */
export async function patchLandingDraft(deps, input, actor, options = {}) {
    const model = deps.editor.model;
    for (let attempt = 0; attempt < CAS_ATTEMPTS; attempt++) {
        const record = await ensureDraft(deps, actor.id);
        const before = readStoredDocument(deps, record.documento);
        let applied;
        try {
            applied = applyLandingOps(before, input.ops);
        }
        catch (error) {
            if (error instanceof LandingOpError)
                throw new DomainError(409, error.message, "DRAFT_CONFLICT");
            throw error;
        }
        const next = validateDraftDocument(model, applied, changedSlotIds(before, applied, input.ops));
        await options.guard?.(before, input.ops);
        const structural = input.ops.some(isStructuralOp);
        const logged = input.confirmar || structural || Boolean(options.historyAction);
        const descricao = describeLandingOps(model, before, input.ops);
        const entry = logged ? { em: new Date(), por: actor.id, acao: options.historyAction ?? (structural ? "estrutura" : "editar"), descricao, pedido: options.pedido ?? null } : null;
        const saved = {
            documento: next,
            revisao: record.revisao + 1,
            baseVersao: record.baseVersao,
            atualizadoEm: new Date(),
            atualizadoPor: actor.id,
            historico: entry ? [...record.historico, entry].slice(-LANDING_HISTORY_MAX) : record.historico,
        };
        if (!(await deps.editor.drafts.replace(record.revisao, saved)))
            continue;
        if (logged) {
            const fields = input.ops.filter((op) => op.op === "set-field" || op.op === "set-motion");
            const fieldName = (op) => (op.op === "set-motion" ? `movimento.${op.alvo}${op.id ? `.${op.id}` : ""}.${op.campo}` : op.op === "set-field" ? `${op.bloco}.${op.campo}` : "");
            await recordAudit({
                userId: actor.id,
                entidade: deps.editor.draftAuditEntity ?? "LandingRascunho",
                entidadeId: "rascunho",
                acao: options.auditAction ?? "EDITAR",
                antes: { revisao: record.revisao, ...(fields.length === 1 ? { campo: fieldName(fields[0]), valor: auditField(before, fields[0]) } : {}) },
                depois: { revisao: saved.revisao, descricao, operacoes: input.ops.map((op) => op.op), ...(fields.length === 1 ? { valor: auditField(next, fields[0]) } : {}), ...(options.pedido ? { pedido: options.pedido.slice(0, 500) } : {}) },
            });
        }
        const touched = new Set();
        const sections = new Set();
        for (const op of input.ops) {
            if ("bloco" in op && typeof op.bloco === "string")
                touched.add(op.bloco);
            else if ("bloco" in op && op.bloco && typeof op.bloco === "object")
                touched.add(String(op.bloco.id));
            if ("secao" in op && typeof op.secao === "string")
                sections.add(op.secao);
            if (op.op === "set-motion" && op.id)
                (op.alvo === "bloco" ? touched : sections).add(op.id);
        }
        const names = await deps.names([actor.id]);
        await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.patched, { revisao: saved.revisao, clientId: input.clientId, por: actor.id, porNome: names.get(actor.id) ?? null, blocos: [...touched], secoes: [...sections] });
        return { revisao: saved.revisao, documento: next };
    }
    throw new DomainError(409, "Muitas pessoas editando ao mesmo tempo. Tente de novo.", "DRAFT_BUSY");
}
/**
 * Troca o rascunho inteiro (restaurar uma versão, descartar, depois de publicar). Com `revisao`, só troca se o rascunho
 * gravado ainda estiver nessa revisão (CAS no banco): nada editado depois dela é apagado (409 `DRAFT_CHANGED`).
 */
export async function resetLandingDraft(deps, input, actor) {
    for (let attempt = 0; attempt < CAS_ATTEMPTS; attempt++) {
        const record = await ensureDraft(deps, actor.id);
        if (input.revisao !== undefined && record.revisao !== input.revisao)
            throw new DomainError(409, LANDING_RESET_CHANGED_MESSAGE, "DRAFT_CHANGED");
        const saved = {
            documento: input.documento,
            revisao: record.revisao + 1,
            baseVersao: input.baseVersao ?? record.baseVersao,
            atualizadoEm: new Date(),
            atualizadoPor: actor.id,
            historico: [...record.historico, { em: new Date(), por: actor.id, acao: input.acao, descricao: input.descricao, pedido: null }].slice(-LANDING_HISTORY_MAX),
        };
        if (!(await deps.editor.drafts.replace(record.revisao, saved)))
            continue;
        const names = await deps.names([actor.id]);
        await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.reset, { revisao: saved.revisao, motivo: input.acao, por: actor.id, porNome: names.get(actor.id) ?? null });
        return toDraftDto(deps, saved);
    }
    throw new DomainError(409, "Muitas pessoas editando ao mesmo tempo. Tente de novo.", "DRAFT_BUSY");
}
/** Depois de publicar: o rascunho continua o mesmo, com a nova versão como base e a publicação no histórico. */
export async function markDraftPublished(deps, versao, resumo, actor) {
    for (let attempt = 0; attempt < CAS_ATTEMPTS; attempt++) {
        const record = await ensureDraft(deps, actor.id);
        const saved = { ...record, baseVersao: versao, historico: [...record.historico, { em: new Date(), por: actor.id, acao: "publicar", descricao: `Publicou a versão ${versao}: ${resumo}`, pedido: null }].slice(-LANDING_HISTORY_MAX) };
        if (await deps.editor.drafts.replace(record.revisao, saved))
            return;
    }
    log(deps).warn({ versao }, "[landing] Não foi possível registrar a publicação no histórico do rascunho");
}
/**
 * Registra no histórico do rascunho algo que não muda o documento (ex.: o desfecho de um pedido à IA). A `revisao` não
 * muda: quem está editando não recebe 409 por causa disso. Sem rascunho ainda, nada é registrado.
 */
export async function appendLandingHistory(deps, entry) {
    for (let attempt = 0; attempt < CAS_ATTEMPTS; attempt++) {
        const record = await deps.editor.drafts.get();
        if (!record)
            return;
        const saved = { ...record, historico: [...record.historico, { em: new Date(), ...entry }].slice(-LANDING_HISTORY_MAX) };
        if (await deps.editor.drafts.replace(record.revisao, saved))
            return;
    }
    log(deps).warn({ acao: entry.acao }, "[landing] Não foi possível registrar no histórico do rascunho");
}
export async function landingDraftSummary(deps, actorId) {
    const [record, current] = await Promise.all([ensureDraft(deps, actorId), deps.current()]);
    const draft = readStoredDocument(deps, record.documento);
    const diff = diffLandingDocuments(current.documento, draft);
    return { diff, texto: hasLandingChanges(diff) ? formatLandingDiff(diff) : "Sem alterações", avisos: landingDocumentWarnings(deps.editor.model, draft), proximaVersao: current.versao + 1 };
}
