import type { LandingDevice } from "../../document/tokens";
import { type LandingLockDto } from "../../editor-contract";
/**
 * Edição simultânea no navegador: travas (a do elemento selecionado, com sinal a cada 10 s), presença (quem está no
 * editor, com nome e cor) e os client events de cursor e seleção (no máximo 10 por segundo, sem gravação; o formato é
 * conferido ao receber, porque não passa pelo servidor). Sem tempo real, só as travas (relidas ao agir).
 */
export interface LandingPresenceMember {
    id: string;
    nome: string;
    /** Token da cor (`chart-1`…`chart-6`); a amostra usa `var(--{cor})`. */
    cor: string;
}
export interface LandingRemoteCursor {
    member: LandingPresenceMember;
    x: number;
    y: number;
    modo: LandingDevice;
    at: number;
}
export interface LandingRemoteSelection {
    member: LandingPresenceMember;
    blocoId: string | null;
    secaoId: string | null;
}
export interface LandingCollaboration {
    clientId: string;
    locks: LandingLockDto[];
    /** Trava de OUTRA sessão no bloco (ou `null`). */
    otherLock(blockId: string): LandingLockDto | null;
    /** Pega a trava (recusa com o motivo). */
    lock(blockId: string): Promise<boolean>;
    unlock(blockId: string): void;
    /** Houve interação (o sinal seguinte também renova a interação). */
    touch(): void;
    members: LandingPresenceMember[];
    me: string | null;
    cursors: LandingRemoteCursor[];
    selections: LandingRemoteSelection[];
    sendCursor(x: number, y: number, modo: LandingDevice): void;
    sendSelection(blocoId: string | null, secaoId: string | null): void;
    refreshLocks(): void;
}
export declare function useLandingCollaboration(enabled: boolean, clientId: string): LandingCollaboration;
