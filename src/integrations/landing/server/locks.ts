import type { IntegrationsActor } from "../../../server/runtime"
import { DomainError } from "../../../server/services"
import type { LandingDocument } from "../document/definition"
import { landingOpTargets, type LandingOp } from "../document/ops"
import { findBlock } from "../document/rules"
import { LANDING_EDITOR_EVENTS, LANDING_LOCK_IDLE_MS, LANDING_LOCK_SIGNAL_MS, type LandingLockDto, type LandingLockReason } from "../editor-contract"
import { publishEditorEvent, type LandingEditorDeps } from "./editor"

/**
 * Travas de elementos do editor da Landing Page (SOMENTE servidor): quem edita um bloco o trava para os outros. A
 * trava vence com 30 s sem sinal (a aba fechou ou perdeu a conexão) ou 5 min sem interação; o vencimento é conferido
 * ao ler e pelo agendador interno, que remove as vencidas e avisa o editor. O que já foi digitado continua salvo.
 */

export interface StoredLandingLock {
    blocoId: string
    dono: string
    clientId: string
    motivo: LandingLockReason
    sinalEm: Date
    interacaoEm: Date
    /** Proposta de IA que mantém a trava (até aplicar ou descartar). */
    propostaId?: string | null
}

export interface LandingLockStore {
    list(): Promise<StoredLandingLock[]>
    /** Cria a trava se o bloco estiver livre (ou com trava vencida, que é substituída). `false` = outra sessão tem. */
    acquire(lock: StoredLandingLock, expiredBefore: { sinal: Date; interacao: Date }): Promise<boolean>
    /** Renova as travas da sessão (`interacao` também renova a interação). */
    heartbeat(clientId: string, now: Date, interacao: boolean): Promise<void>
    /** Solta a trava da sessão (as da IA só com `includeAi`: desmarcar o elemento não cancela a IA). */
    release(blocoId: string, clientId: string, includeAi?: boolean): Promise<boolean>
    /** Renova o sinal das travas de uma proposta de IA (o servidor ainda está gerando). */
    heartbeatProposal(propostaId: string, now: Date): Promise<void>
    /** Remove as travas vencidas e devolve os blocos liberados. */
    releaseExpired(expiredBefore: { sinal: Date; interacao: Date }): Promise<string[]>
}

export const lockExpiry = (now: Date) => ({ sinal: new Date(now.getTime() - LANDING_LOCK_SIGNAL_MS), interacao: new Date(now.getTime() - LANDING_LOCK_IDLE_MS) })

export function isLockExpired(lock: Pick<StoredLandingLock, "sinalEm" | "interacaoEm" | "motivo">, now: Date): boolean {
    const expiry = lockExpiry(now)
    // A trava da IA não vence por falta de interação (ela dura até aplicar ou descartar a proposta).
    return new Date(lock.sinalEm) < expiry.sinal || (lock.motivo !== "ia" && new Date(lock.interacaoEm) < expiry.interacao)
}

function requireLocks(deps: LandingEditorDeps): LandingLockStore {
    if (!deps.editor.locks) throw new DomainError(501, "As travas do editor não estão configuradas", "LOCKS_DISABLED")
    return deps.editor.locks
}

export async function activeLocks(deps: LandingEditorDeps, now = new Date()): Promise<StoredLandingLock[]> {
    if (!deps.editor.locks) return []
    return (await deps.editor.locks.list()).filter((lock) => !isLockExpired(lock, now))
}

export async function listLandingLocks(deps: LandingEditorDeps): Promise<LandingLockDto[]> {
    const locks = await activeLocks(deps)
    const names = await deps.names(locks.map((lock) => lock.dono))
    return locks.map((lock) => ({ blocoId: lock.blocoId, dono: lock.dono, donoNome: names.get(lock.dono) ?? null, clientId: lock.clientId, motivo: lock.motivo, propostaId: lock.propostaId ?? null }))
}

export const lockedMessage = (name: string | null) => `${name ?? "Outra pessoa"} está editando este elemento. Aguarde a liberação.`

export async function acquireLandingLock(deps: LandingEditorDeps, input: { blocoId: string; clientId: string; motivo?: LandingLockReason; propostaId?: string | null }, actor: IntegrationsActor, doc?: LandingDocument): Promise<void> {
    const store = requireLocks(deps)
    if (doc && !findBlock(doc, input.blocoId)) throw new DomainError(404, "O elemento não existe mais.", "NOT_FOUND")
    const now = new Date()
    const aiLock = (await activeLocks(deps, now)).find((lock) => lock.blocoId === input.blocoId && lock.motivo === "ia")
    if (aiLock && (input.motivo ?? "pessoa") !== "ia") throw new DomainError(409, "A IA está trabalhando neste elemento. Aplique ou descarte a proposta primeiro.", "LOCKED")
    const ok = await store.acquire({ blocoId: input.blocoId, dono: actor.id, clientId: input.clientId, motivo: input.motivo ?? "pessoa", sinalEm: now, interacaoEm: now, propostaId: input.propostaId ?? null }, lockExpiry(now))
    if (!ok) {
        const holder = (await activeLocks(deps, now)).find((lock) => lock.blocoId === input.blocoId)
        if (!holder || holder.clientId !== input.clientId) {
            const names = holder ? await deps.names([holder.dono]) : new Map<string, string>()
            throw new DomainError(409, lockedMessage(holder ? (names.get(holder.dono) ?? null) : null), "LOCKED")
        }
        return
    }
    await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.locks, { blocos: [input.blocoId] })
}

export async function releaseLandingLock(deps: LandingEditorDeps, input: { blocoId: string; clientId: string }): Promise<void> {
    if (await requireLocks(deps).release(input.blocoId, input.clientId)) await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.locks, { blocos: [input.blocoId] })
}

export async function heartbeatLandingLocks(deps: LandingEditorDeps, input: { clientId: string; interacao: boolean }): Promise<void> {
    await requireLocks(deps).heartbeat(input.clientId, new Date(), input.interacao)
}

/** Agendador interno: remove as travas vencidas e avisa o editor (nada a fazer = nenhum evento). */
export async function releaseExpiredLandingLocks(deps: LandingEditorDeps, now = new Date()): Promise<string[]> {
    if (!deps.editor.locks) return []
    // Trava da IA vencida = quem pediu perdeu a conexão: a proposta dela é descartada junto.
    const proposals = (await deps.editor.locks.list()).filter((lock) => lock.propostaId && isLockExpired(lock, now)).map((lock) => lock.propostaId!)
    const released = await deps.editor.locks.releaseExpired(lockExpiry(now))
    if (released.length) await publishEditorEvent(deps, LANDING_EDITOR_EVENTS.locks, { blocos: released })
    if (proposals.length) {
        const { discardProposalsOf } = await import("./ai")
        await discardProposalsOf(deps, proposals)
    }
    return released
}

/**
 * Guarda da gravação: nenhuma operação pode atingir um bloco travado por OUTRA sessão. Mover ou remover uma seção
 * confere todos os blocos dela. Lança 409 com o nome de quem está editando.
 */
export async function assertUnlocked(deps: LandingEditorDeps, doc: LandingDocument, ops: readonly LandingOp[], clientId: string): Promise<void> {
    if (!deps.editor.locks) return
    const locks = (await activeLocks(deps)).filter((lock) => lock.clientId !== clientId)
    if (!locks.length) return
    const targets = new Set(ops.flatMap((op) => landingOpTargets(doc, op).blocks))
    const holder = locks.find((lock) => targets.has(lock.blocoId))
    if (!holder) return
    const names = await deps.names([holder.dono])
    const label = findBlock(doc, holder.blocoId) ? lockedMessage(names.get(holder.dono) ?? null) : lockedMessage(null)
    throw new DomainError(409, label, "LOCKED")
}
