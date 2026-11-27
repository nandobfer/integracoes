import type { NormalizedSpec } from "../../core/openapi/types";
/**
 * Localiza e baixa a especificação OpenAPI 3.x a partir da URL cadastrada na integração.
 *
 * A URL pode ser o próprio JSON (`/openapi.json`) ou a página do Swagger UI (FastAPI `/docs`,
 * `swagger-ui`). Para HTML, procura a URL da especificação no próprio HTML (`url:` do
 * `SwaggerUIBundle`), no `swagger-initializer.js` e, por fim, tenta `openapi.json` ao lado.
 */
export declare const SPEC_FETCH_TIMEOUT_MS = 10000;
export declare const SPEC_MAX_BYTES: number;
export interface LoadedSpec {
    spec: NormalizedSpec;
    specUrl: string;
    fetchedAt: string;
}
export declare function clearSpecCache(): void;
/** Candidatas a URL da especificação encontradas num HTML/JS do Swagger UI. */
export declare function findSpecUrlCandidates(text: string, pageUrl: string): string[];
export declare function loadOpenApiSpec(swaggerUrl: string, options?: {
    refresh?: boolean;
}): Promise<LoadedSpec>;
