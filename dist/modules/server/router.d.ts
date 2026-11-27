/**
 * Roteador HTTP da central (Request/Response Web). O app monta um catch-all por ponto de montagem
 * (no Next: `src/app/api/integrations/[...path]/route.ts` → `handleIntegrationsRequest(req, { mount:
 * "integrations", segments })`). Rotas genéricas e rotas próprias dos adaptadores são DADOS: nenhuma
 * pasta fixa do Next é exigida.
 */
declare const DEFAULT_MOUNT = "integrations";
declare function json(body: unknown, status?: number): Response;
declare const ok: (data: unknown, extra?: Record<string, unknown>) => Response;
declare const fail: (error: string, status?: number, extra?: Record<string, unknown>) => Response;
interface HandleOptions {
    /** Ponto de montagem (padrão: `integrations`). */
    mount?: string;
    /** Segmentos depois do ponto de montagem (`params.path` do catch-all). */
    segments?: readonly string[];
}
/** Atende uma requisição da central. Responde 404 quando nenhuma rota casa. */
declare function handleIntegrationsRequest(request: Request, options?: HandleOptions): Promise<Response>;
/**
 * Handlers prontos para o catch-all do Next (`export const { GET, POST, PATCH, PUT, DELETE } =
 * nextIntegrationsHandlers("integrations")`).
 */
declare function nextIntegrationsHandlers(mount?: string): {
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

export { DEFAULT_MOUNT, type HandleOptions, fail, handleIntegrationsRequest, json, nextIntegrationsHandlers, ok };
