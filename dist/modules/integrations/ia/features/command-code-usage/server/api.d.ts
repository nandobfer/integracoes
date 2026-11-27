import { type CcCredits, type CcSubscription, type CcSummary, type CcWhoami } from "../schemas";
export declare class CommandCodeAlphaError extends Error {
    readonly status: number | null;
    /** O endpoint sumiu ou mudou de formato: a assinatura não é legível pela API da CLI. */
    readonly unavailable: boolean;
    constructor(message: string, status: number | null, 
    /** O endpoint sumiu ou mudou de formato: a assinatura não é legível pela API da CLI. */
    unavailable: boolean);
}
export declare function fetchCcWhoami(apiKey: string, signal?: AbortSignal): Promise<CcWhoami>;
export declare function fetchCcCredits(apiKey: string, orgId: string | null, signal?: AbortSignal): Promise<CcCredits>;
export declare function fetchCcSubscription(apiKey: string, orgId: string | null, signal?: AbortSignal): Promise<CcSubscription>;
/** Totais desde `sinceMs` até agora (`since` em ISO). */
export declare function fetchCcSummary(apiKey: string, orgId: string | null, sinceMs: number, signal?: AbortSignal): Promise<CcSummary>;
