import { AiProviderId } from './providers.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/**
 * Conexão de um provedor de IA confirmada na hora (SOMENTE servidor). O status gravado vem do
 * último teste (manual ou da rotina periódica): uma falha passageira não pode bloquear as ações
 * até o próximo teste. Quando o gravado diz "desconectado", testa o provedor de verdade antes de
 * recusar e, se ele responder, regrava o status em segundo plano.
 */
interface AiProviderConnection {
    configured: boolean;
    connected: boolean;
    /** Motivo real da falha (sem segredos) quando o teste na hora falhou. */
    detail: string | null;
    /** O teste na hora estourou o limite (o provedor pode estar só lento). */
    timedOut?: boolean;
}
declare const CONNECTION_PROBE_TIMEOUT_MS = 8000;
/** Teste curto para telas de leitura (não seguram o carregamento). */
declare const CONNECTION_READ_PROBE_TIMEOUT_MS = 2000;
/** Quanto vale um teste que passou; o que falhou vale bem menos, para a conexão que voltou valer logo. */
declare const CONNECTION_PROBE_CACHE_MS = 15000;
declare const CONNECTION_PROBE_FAILURE_CACHE_MS = 1500;
declare function resetAiConnectionProbes(): void;
declare function confirmAiProviderConnection(providerId: AiProviderId, options?: {
    timeoutMs?: number;
}): Promise<AiProviderConnection>;

export { type AiProviderConnection, CONNECTION_PROBE_CACHE_MS, CONNECTION_PROBE_FAILURE_CACHE_MS, CONNECTION_PROBE_TIMEOUT_MS, CONNECTION_READ_PROBE_TIMEOUT_MS, confirmAiProviderConnection, resetAiConnectionProbes };
