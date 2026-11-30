import type { LandingOp } from "../../document/ops";
/**
 * Pilha de desfazer/refazer do editor (módulo PURO). Vale só na sessão e só para as próprias ações. Alterações
 * seguidas com a mesma chave (digitar no mesmo campo) em menos de `LANDING_COALESCE_MS` viram um passo só.
 */
export declare const LANDING_UNDO_LIMIT = 100;
export declare const LANDING_COALESCE_MS = 1000;
export interface LandingCommand {
    label: string;
    ops: LandingOp[];
    /** Operações que desfazem (na ordem de aplicar). */
    inverse: LandingOp[];
    /** Blocos atingidos (conflito com outra pessoa). */
    blocks: string[];
    /** Revisão do rascunho quando a ação foi feita. */
    revisao: number;
    key: string | null;
    at: number;
}
export interface LandingCommandStack {
    past: LandingCommand[];
    future: LandingCommand[];
}
export declare const emptyCommandStack: () => LandingCommandStack;
export declare function recordCommand(stack: LandingCommandStack, command: LandingCommand): LandingCommandStack;
export declare function popUndo(stack: LandingCommandStack): {
    stack: LandingCommandStack;
    command: LandingCommand | null;
};
export declare function popRedo(stack: LandingCommandStack): {
    stack: LandingCommandStack;
    command: LandingCommand | null;
};
/** Depois de desfazer: a ação vai para "refazer". */
export declare const pushFuture: (stack: LandingCommandStack, command: LandingCommand) => LandingCommandStack;
/** Depois de refazer: a ação volta para "desfazer". */
export declare const pushPast: (stack: LandingCommandStack, command: LandingCommand) => LandingCommandStack;
export interface LandingRemoteChange {
    by: string | null;
    revisao: number;
}
/** Quem alterou depois (ou trava) algum bloco da ação: o desfazer pula e avisa. */
export declare function commandConflict(command: LandingCommand, changes: ReadonlyMap<string, LandingRemoteChange>, lockedBy: (blockId: string) => string | null): string | null;
export declare const conflictMessage: (who: string) => string;
