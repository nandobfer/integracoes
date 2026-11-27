/**
 * Leitura de respostas HTTP com limite de tamanho (explorador das integrações). Corta o corpo
 * no limite em vez de carregar tudo em memória.
 */
declare function readLimitedText(response: Response, maxBytes: number): Promise<{
    text: string;
    truncated: boolean;
}>;
/** `fetch` com timeout próprio, respeitando também um sinal externo (cancelamento do cliente). */
declare function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number, signal?: AbortSignal): Promise<Response>;
declare function isTimeoutError(error: unknown): boolean;

export { fetchWithTimeout, isTimeoutError, readLimitedText };
