import { CcCredits, CcSubscription, CcSummary, CcWhoami } from '../schemas.js';
import 'zod';

declare class CommandCodeAlphaError extends Error {
    readonly status: number | null;
    /** O endpoint sumiu ou mudou de formato: a assinatura não é legível pela API da CLI. */
    readonly unavailable: boolean;
    constructor(message: string, status: number | null, 
    /** O endpoint sumiu ou mudou de formato: a assinatura não é legível pela API da CLI. */
    unavailable: boolean);
}
declare function fetchCcWhoami(apiKey: string, signal?: AbortSignal): Promise<CcWhoami>;
declare function fetchCcCredits(apiKey: string, orgId: string | null, signal?: AbortSignal): Promise<CcCredits>;
declare function fetchCcSubscription(apiKey: string, orgId: string | null, signal?: AbortSignal): Promise<CcSubscription>;
/** Totais desde `sinceMs` até agora (`since` em ISO). */
declare function fetchCcSummary(apiKey: string, orgId: string | null, sinceMs: number, signal?: AbortSignal): Promise<CcSummary>;

export { CommandCodeAlphaError, fetchCcCredits, fetchCcSubscription, fetchCcSummary, fetchCcWhoami };
