/** Barreiras do lote antes da validação do conteúdo. */
export declare const TELEMETRY_REJECTIONS: readonly ["unauthorized", "origin", "rate", "type", "size", "schema"];
export type TelemetryRejection = (typeof TELEMETRY_REJECTIONS)[number];
export declare const REJECTION_STATUS: Record<TelemetryRejection, number>;
/** Origem igual à do app. O navegador sempre envia `Origin` em POST; sem ele, o lote não veio de uma página. */
export declare function isSameOrigin(request: Request): boolean;
/** Lê o corpo sem passar do limite, mesmo sem `Content-Length`. `null` = grande demais. */
export declare function readLimitedBody(request: Request, limit?: number): Promise<string | null>;
export interface IngestState {
    sessions: Map<string, {
        minute: number;
        count: number;
    }>;
    batchIds: Set<string>;
}
export declare const createIngestState: () => IngestState;
/** Conta um lote da sessão; `false` acima do limite por minuto. */
export declare function allowBatch(state: IngestState, session: string, now: number): boolean;
/** `false` quando o lote já foi contado (a resposta anterior se perdeu). */
export declare function registerBatch(state: IngestState, id: string): boolean;
