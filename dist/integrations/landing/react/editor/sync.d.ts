import { type LandingOp } from "../../document/ops";
import type { LandingDocument, LandingKitModel } from "../../document/definition";
import type { LandingDraftDto, LandingDraftPatchInput, LandingDraftPatchResult } from "../../editor-contract";
/**
 * Sincronização do rascunho (módulo de cliente sem React): o documento do servidor + as operações locais ainda não
 * gravadas formam a prévia (otimista). Digitação no mesmo campo é agrupada; o salvamento sai depois de 800 ms parado
 * (ou na hora, ao confirmar). Falha de rede mantém a fila e mostra "Erro ao salvar — tentar novamente"; recusa do
 * servidor (regra, trava, elemento removido) descarta só o lote recusado, avisa e relê o rascunho.
 */
export type LandingSaveStatus = "salvo" | "salvando" | "pendente" | "erro";
export interface LandingSyncSnapshot {
    doc: LandingDocument;
    revisao: number;
    status: LandingSaveStatus;
    error: string | null;
}
export interface LandingSyncTransport {
    patch(input: LandingDraftPatchInput): Promise<LandingDraftPatchResult>;
    draft(): Promise<LandingDraftDto>;
}
export interface LandingSyncCallbacks {
    /** Recusa do servidor (mensagem para a pessoa). */
    onRejected(message: string): void;
    /** Lote gravado (`confirmar` = entrou no histórico). */
    onSaved?(confirmed: boolean): void;
    /** Bloco alterado por outra pessoa (desfazer pula a ação sobre ele). */
    onRemoteChange?(blocks: string[], by: string | null, revisao: number): void;
}
export declare const LANDING_SAVE_DELAY_MS = 800;
export declare class LandingDraftSync {
    private readonly model;
    private readonly transport;
    readonly clientId: string;
    private readonly callbacks;
    private server;
    private pending;
    private inflight;
    private confirmPending;
    private status;
    private error;
    private snapshot;
    private listeners;
    private timer;
    private refetchTimer;
    private disposed;
    constructor(model: LandingKitModel, transport: LandingSyncTransport, clientId: string, initial: {
        documento: LandingDocument;
        revisao: number;
    }, callbacks: LandingSyncCallbacks);
    subscribe: (listener: () => void) => () => boolean;
    getSnapshot: () => LandingSyncSnapshot;
    private emit;
    /** Servidor + fila; operação que deixou de valer (elemento removido por outra pessoa) sai da fila. */
    private compute;
    /** Documento resultante, se as operações valem (sem enfileirar). */
    preview(ops: readonly LandingOp[]): {
        ok: true;
        doc: LandingDocument;
    } | {
        ok: false;
        message: string;
    };
    /**
     * Aplica operações na prévia e agenda a gravação. Inválidas voltam com a mensagem e NÃO entram na fila.
     * `key` agrupa a digitação de um campo; `confirm` grava na hora e registra no histórico.
     */
    apply(ops: readonly LandingOp[], options?: {
        key?: string | null;
        confirm?: boolean;
    }): {
        ok: true;
    } | {
        ok: false;
        message: string;
    };
    private schedule;
    /** Envia a fila agora (também o "tentar novamente"). */
    flush(): Promise<void>;
    /** Relê o rascunho do servidor (a fila local continua por cima). */
    refetch(): Promise<void>;
    /** Evento de outra sessão: relê (agrupado) se a revisão é nova. */
    remotePatched(payload: {
        revisao: number;
        clientId: string;
        blocos?: string[];
        porNome?: string | null;
    }): void;
    /** Rascunho trocado inteiro (descartar/restaurar/publicação): a fila local é descartada. */
    reset(draft: {
        documento: LandingDocument;
        revisao: number;
    }): void;
    get hasUnsaved(): boolean;
    /** Liga (de novo) a sincronização: o StrictMode desmonta e remonta o editor com a mesma instância. */
    activate(): void;
    dispose(): void;
}
