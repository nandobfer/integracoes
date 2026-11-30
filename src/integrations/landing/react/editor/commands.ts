import type { LandingOp } from "../../document/ops"

/**
 * Pilha de desfazer/refazer do editor (módulo PURO). Vale só na sessão e só para as próprias ações. Alterações
 * seguidas com a mesma chave (digitar no mesmo campo) em menos de `LANDING_COALESCE_MS` viram um passo só.
 */

export const LANDING_UNDO_LIMIT = 100
export const LANDING_COALESCE_MS = 1000

export interface LandingCommand {
    label: string
    ops: LandingOp[]
    /** Operações que desfazem (na ordem de aplicar). */
    inverse: LandingOp[]
    /** Blocos atingidos (conflito com outra pessoa). */
    blocks: string[]
    /** Revisão do rascunho quando a ação foi feita. */
    revisao: number
    key: string | null
    at: number
}

export interface LandingCommandStack {
    past: LandingCommand[]
    future: LandingCommand[]
}

export const emptyCommandStack = (): LandingCommandStack => ({ past: [], future: [] })

export function recordCommand(stack: LandingCommandStack, command: LandingCommand): LandingCommandStack {
    const last = stack.past[stack.past.length - 1]
    if (command.key && last && last.key === command.key && command.at - last.at < LANDING_COALESCE_MS) {
        // Mesmo campo em sequência: mantém a inversa do primeiro passo e a ida do último.
        const merged: LandingCommand = { ...last, ops: command.ops, at: command.at, blocks: [...new Set([...last.blocks, ...command.blocks])] }
        return { past: [...stack.past.slice(0, -1), merged], future: [] }
    }
    return { past: [...stack.past, command].slice(-LANDING_UNDO_LIMIT), future: [] }
}

export function popUndo(stack: LandingCommandStack): { stack: LandingCommandStack; command: LandingCommand | null } {
    const command = stack.past[stack.past.length - 1] ?? null
    if (!command) return { stack, command: null }
    return { stack: { past: stack.past.slice(0, -1), future: stack.future }, command }
}

export function popRedo(stack: LandingCommandStack): { stack: LandingCommandStack; command: LandingCommand | null } {
    const command = stack.future[0] ?? null
    if (!command) return { stack, command: null }
    return { stack: { past: stack.past, future: stack.future.slice(1) }, command }
}

/** Depois de desfazer: a ação vai para "refazer". */
export const pushFuture = (stack: LandingCommandStack, command: LandingCommand): LandingCommandStack => ({ past: stack.past, future: [{ ...command, key: null }, ...stack.future] })

/** Depois de refazer: a ação volta para "desfazer". */
export const pushPast = (stack: LandingCommandStack, command: LandingCommand): LandingCommandStack => ({ past: [...stack.past, { ...command, key: null }].slice(-LANDING_UNDO_LIMIT), future: stack.future })

export interface LandingRemoteChange {
    by: string | null
    revisao: number
}

/** Quem alterou depois (ou trava) algum bloco da ação: o desfazer pula e avisa. */
export function commandConflict(command: LandingCommand, changes: ReadonlyMap<string, LandingRemoteChange>, lockedBy: (blockId: string) => string | null): string | null {
    for (const blockId of command.blocks) {
        const locker = lockedBy(blockId)
        if (locker) return locker
        const change = changes.get(blockId)
        if (change && change.revisao > command.revisao) return change.by ?? "Outra pessoa"
    }
    return null
}

export const conflictMessage = (who: string) => `Não foi possível desfazer: ${who} alterou este elemento`
