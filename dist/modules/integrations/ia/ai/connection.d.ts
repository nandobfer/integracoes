import { type AiProviderId } from "./providers";
/**
 * Conexão de um provedor de IA confirmada na hora (SOMENTE servidor). O status gravado vem do
 * último teste (manual ou da rotina periódica): uma falha passageira não pode bloquear as ações
 * até o próximo teste. Quando o gravado diz "desconectado", testa o provedor de verdade antes de
 * recusar e, se ele responder, regrava o status em segundo plano.
 */
export interface AiProviderConnection {
    configured: boolean;
    connected: boolean;
    /** Motivo real da falha (sem segredos) quando o teste na hora falhou. */
    detail: string | null;
    /** O teste na hora estourou o limite (o provedor pode estar só lento). */
    timedOut?: boolean;
}
export declare const CONNECTION_PROBE_TIMEOUT_MS = 8000;
/** Teste curto para telas de leitura (não seguram o carregamento). */
export declare const CONNECTION_READ_PROBE_TIMEOUT_MS = 2000;
/** Quanto vale um teste que passou; o que falhou vale bem menos, para a conexão que voltou valer logo. */
export declare const CONNECTION_PROBE_CACHE_MS = 15000;
export declare const CONNECTION_PROBE_FAILURE_CACHE_MS = 1500;
export declare function resetAiConnectionProbes(): void;
export declare function confirmAiProviderConnection(providerId: AiProviderId, options?: {
    timeoutMs?: number;
}): Promise<AiProviderConnection>;
