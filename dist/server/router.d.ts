/**
 * Roteador HTTP da central (Request/Response Web). O app monta um catch-all por ponto de montagem
 * (no Next: `src/app/api/integrations/[[...path]]/route.ts`, catch-all OPCIONAL porque a raiz é a lista →
 * `handleIntegrationsRequest(req, { mount: "integrations", segments })`; pontos de montagem sem rota na raiz usam
 * `[...path]`). Rotas genéricas e rotas próprias dos adaptadores são DADOS: nenhuma
 * pasta fixa do Next é exigida.
 */
export declare const DEFAULT_MOUNT = "integrations";
export declare function json(body: unknown, status?: number): Response;
export declare const ok: (data: unknown, extra?: Record<string, unknown>) => Response;
export declare const fail: (error: string, status?: number, extra?: Record<string, unknown>) => Response;
export interface HandleOptions {
    /** Ponto de montagem (padrão: `integrations`). */
    mount?: string;
    /** Segmentos depois do ponto de montagem (`params.path` do catch-all). */
    segments?: readonly string[];
}
/** Atende uma requisição da central. Responde 404 quando nenhuma rota casa. */
export declare function handleIntegrationsRequest(request: Request, options?: HandleOptions): Promise<Response>;
/**
 * Handlers prontos para o catch-all do Next (`export const { GET, POST, PATCH, PUT, DELETE } =
 * nextIntegrationsHandlers("integrations")`).
 */
export declare function nextIntegrationsHandlers(mount?: string): {
    GET: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
    POST: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
    PATCH: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
    PUT: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
    DELETE: (request: Request, context: {
        params: Promise<{
            path?: string[];
        }>;
    }) => Promise<Response>;
};
