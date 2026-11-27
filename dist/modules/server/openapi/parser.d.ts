import { NormalizedSpec, SchemaNode, HttpMethod } from '../../core/openapi/types.js';

/**
 * Normaliza uma especificação OpenAPI 3.0/3.1 (JSON já parseado) para o explorador.
 *
 * - `$ref` para `#/components/schemas/X` vira `{ ref: "X" }` (resolução sob demanda no cliente,
 *   ciclos inofensivos); `$ref` locais de parâmetros, corpos e respostas são resolvidos aqui.
 * - `allOf` é mesclado (propriedades e obrigatórios); `oneOf`/`anyOf` viram alternativas.
 * - Operações sem `operationId` são identificadas por `"MÉTODO /caminho"` (a chave usada na
 *   execução é sempre esta, que é única por definição).
 * - Swagger 2.0 e qualquer coisa que não seja OpenAPI 3.x são recusados com mensagem em pt-BR.
 */
declare class OpenApiSpecError extends Error {
    constructor(message: string);
}
type Json = Record<string, unknown>;
/** Resolve um JSON Pointer local (`#/a/b~1c`). */
declare function resolvePointer(doc: Json, ref: string): unknown;
declare function schemaNameFromRef(ref: string): string | undefined;
/** Converte um schema cru em `SchemaNode`. */
declare function normalizeSchema(doc: Json, raw: unknown, depth?: number, allOfSeen?: Set<string>): SchemaNode;
/** Prefere JSON (`application/json` ou `*+json`); senão o primeiro tipo declarado. */
declare function pickContentType(types: string[]): string | undefined;
declare function operationKey(method: HttpMethod, path: string): string;
declare function parseOpenApiSpec(input: unknown): NormalizedSpec;

export { OpenApiSpecError, normalizeSchema, operationKey, parseOpenApiSpec, pickContentType, resolvePointer, schemaNameFromRef };
