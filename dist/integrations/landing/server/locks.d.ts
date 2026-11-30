import type { IntegrationsActor } from "../../../server/runtime";
import type { LandingDocument } from "../document/definition";
import { type LandingOp } from "../document/ops";
import { type LandingLockDto, type LandingLockReason } from "../editor-contract";
import { type LandingEditorDeps } from "./editor";
/**
 * Travas de elementos do editor da Landing Page (SOMENTE servidor): quem edita um bloco o trava para os outros. A
 * trava vence com 30 s sem sinal (a aba fechou ou perdeu a conexão) ou 5 min sem interação; o vencimento é conferido
 * ao ler e pelo agendador interno, que remove as vencidas e avisa o editor. O que já foi digitado continua salvo.
 */
export interface StoredLandingLock {
    blocoId: string;
    dono: string;
    clientId: string;
    motivo: LandingLockReason;
    sinalEm: Date;
    interacaoEm: Date;
    /** Proposta de IA que mantém a trava (até aplicar ou descartar). */
    propostaId?: string | null;
}
export interface LandingLockStore {
    list(): Promise<StoredLandingLock[]>;
    /** Cria a trava se o bloco estiver livre (ou com trava vencida, que é substituída). `false` = outra sessão tem. */
    acquire(lock: StoredLandingLock, expiredBefore: {
        sinal: Date;
        interacao: Date;
    }): Promise<boolean>;
    /** Renova as travas da sessão (`interacao` também renova a interação). */
    heartbeat(clientId: string, now: Date, interacao: boolean): Promise<void>;
    /** Solta a trava da sessão (as da IA só com `includeAi`: desmarcar o elemento não cancela a IA). */
    release(blocoId: string, clientId: string, includeAi?: boolean): Promise<boolean>;
    /** Renova o sinal das travas de uma proposta de IA (o servidor ainda está gerando). */
    heartbeatProposal(propostaId: string, now: Date): Promise<void>;
    /** Remove as travas vencidas e devolve os blocos liberados. */
    releaseExpired(expiredBefore: {
        sinal: Date;
        interacao: Date;
    }): Promise<string[]>;
}
export declare const lockExpiry: (now: Date) => {
    sinal: Date;
    interacao: Date;
};
export declare function isLockExpired(lock: Pick<StoredLandingLock, "sinalEm" | "interacaoEm" | "motivo">, now: Date): boolean;
export declare function activeLocks(deps: LandingEditorDeps, now?: Date): Promise<StoredLandingLock[]>;
export declare function listLandingLocks(deps: LandingEditorDeps): Promise<LandingLockDto[]>;
export declare const lockedMessage: (name: string | null) => string;
export declare function acquireLandingLock(deps: LandingEditorDeps, input: {
    blocoId: string;
    clientId: string;
    motivo?: LandingLockReason;
    propostaId?: string | null;
}, actor: IntegrationsActor, doc?: LandingDocument): Promise<void>;
export declare function releaseLandingLock(deps: LandingEditorDeps, input: {
    blocoId: string;
    clientId: string;
}): Promise<void>;
export declare function heartbeatLandingLocks(deps: LandingEditorDeps, input: {
    clientId: string;
    interacao: boolean;
}): Promise<void>;
/** Agendador interno: remove as travas vencidas e avisa o editor (nada a fazer = nenhum evento). */
export declare function releaseExpiredLandingLocks(deps: LandingEditorDeps, now?: Date): Promise<string[]>;
/**
 * Guarda da gravação: nenhuma operação pode atingir um bloco travado por OUTRA sessão. Mover ou remover uma seção
 * confere todos os blocos dela. Lança 409 com o nome de quem está editando.
 */
export declare function assertUnlocked(deps: LandingEditorDeps, doc: LandingDocument, ops: readonly LandingOp[], clientId: string): Promise<void>;
