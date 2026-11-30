import { DomainError } from "../../../server/services.js";
import { landingOpTargets } from "../document/ops.js";
import { findBlock } from "../document/rules.js";
import { LANDING_EDITOR_EVENTS, LANDING_LOCK_IDLE_MS, LANDING_LOCK_SIGNAL_MS } from "../editor-contract.js";
import { publishEditorEvent } from "./editor.js";
export const lockExpiry = (now) => ({ sinal: new Date(now.getTime() - LANDING_LOCK_SIGNAL_MS), interacao: new Date(now.getTime() - LANDING_LOCK_IDLE_MS) });
export function isLockExpired(lock, now) {
    const expiry = lockExpiry(now);
    // A trava da IA não vence por falta de interação (ela dura até aplicar ou descartar a proposta).
    return new Date(lock.sinalEm) < expiry.sinal || (lock.motivo !== "ia" && new Date(lock.interacaoEm) < expiry.interacao);
}
function requireLocks(deps) {
    if (!deps.editor.locks)
        throw new DomainError(501, "As travas do editor não estão configuradas", "LOCKS_DISABLED");
    return deps.editor.locks;
}
export async function activeLocks(deps, now = new Date()) {
    if (!deps.editor.locks)
        return [];
    return (await deps.editor.locks.list()).filter((lock) => !isLockExpired(lock, now));
}
export async function listLandingLocks(deps) {
    const locks = await activeLocks(deps);
    const names = await deps.names(locks.map((lock) => lock.dono));
    return locks.map((lock) => ({ blocoId: lock.blocoId, dono: lock.dono, donoNome: names.get(lock.dono) ?? null, clientId: lock.clientId, motivo: lock.motivo, propostaId: lock.propostaId ?? null }));
}
export const lockedMessage = (name) => `${name ?? "Outra pessoa"} está editando este elemento. Aguarde a liberação.`;
export async function acquireLandingLock(deps, input, actor, doc) {
    const store = requireLocks(deps);
    if (doc && !findBlock(doc, input.blocoId))
        throw new DomainError(404, "O elemento não existe mais.", "NOT_FOUND");
    const now = new Date();
    const aiLock = (await activeLocks(deps, now)).find((lock) => lock.blocoId === input.blocoId && lock.motivo === "ia");
    if (aiLock && (input.motivo ?? "pessoa") !== "ia")
        throw new DomainError(409, "A IA está trabalhando neste elemento. Aplique ou descarte a proposta primeiro.", "LOCKED");
    const ok = await store.acquire({ blocoId: input.blocoId, dono: actor.id, clientId: input.clientId, motivo: input.motivo ?? "pessoa", sinalEm: now, interacaoEm: now, propostaId: input.propostaId ?? null }, lockExpiry(now));
    if (!ok) {
        const holder = (await activeLocks(deps, now)).find((lock) => lock.blocoId === input.blocoId);
        if (!holder || holder.clientId !== input.clientId) {
            const names = holder ? await deps.names([holder.dono]) : new Map();
            throw new DomainError(409, lockedMessage(holder ? (names.get(holder.dono) ?? null) : null), "LOCKED");
        }
        return;
    }
    await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.locks, { blocos: [input.blocoId] });
}
export async function releaseLandingLock(deps, input) {
    if (await requireLocks(deps).release(input.blocoId, input.clientId))
        await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.locks, { blocos: [input.blocoId] });
}
export async function heartbeatLandingLocks(deps, input) {
    await requireLocks(deps).heartbeat(input.clientId, new Date(), input.interacao);
}
/** Agendador interno: remove as travas vencidas e avisa o editor (nada a fazer = nenhum evento). */
export async function releaseExpiredLandingLocks(deps, now = new Date()) {
    if (!deps.editor.locks)
        return [];
    // Trava da IA vencida = quem pediu perdeu a conexão: a proposta dela é descartada junto.
    const proposals = (await deps.editor.locks.list()).filter((lock) => lock.propostaId && isLockExpired(lock, now)).map((lock) => lock.propostaId);
    const released = await deps.editor.locks.releaseExpired(lockExpiry(now));
    if (released.length)
        await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.locks, { blocos: released });
    if (proposals.length) {
        const { discardProposalsOf } = await import("./ai.js");
        await discardProposalsOf(deps, proposals);
    }
    return released;
}
/**
 * Guarda da gravação: nenhuma operação pode atingir um bloco travado por OUTRA sessão. Mover ou remover uma seção
 * confere todos os blocos dela. Lança 409 com o nome de quem está editando.
 */
export async function assertUnlocked(deps, doc, ops, clientId) {
    if (!deps.editor.locks)
        return;
    const locks = (await activeLocks(deps)).filter((lock) => lock.clientId !== clientId);
    if (!locks.length)
        return;
    const targets = new Set(ops.flatMap((op) => landingOpTargets(doc, op).blocks));
    const holder = locks.find((lock) => targets.has(lock.blocoId));
    if (!holder)
        return;
    const names = await deps.names([holder.dono]);
    const label = findBlock(doc, holder.blocoId) ? lockedMessage(names.get(holder.dono) ?? null) : lockedMessage(null);
    throw new DomainError(409, label, "LOCKED");
}
