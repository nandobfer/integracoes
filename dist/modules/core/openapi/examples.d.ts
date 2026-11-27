import { SchemaNode, NormalizedSpec, OperationParameter } from './types.js';

declare function resolveSchema(node: SchemaNode | undefined, schemas: NormalizedSpec["schemas"]): SchemaNode | undefined;
/**
 * Exemplo para um schema: `example` → `default` → primeiro `enum` → gerado pelo tipo. Campos
 * `readOnly` ficam fora (não se enviam). Refs circulares param na profundidade máxima.
 */
declare function buildExample(node: SchemaNode | undefined, schemas: NormalizedSpec["schemas"], depth?: number, seen?: ReadonlySet<string>): unknown;
/** Corpo inicial do editor: exemplo declarado na operação ou gerado pelo schema. */
declare function initialBodyText(example: unknown, schema: SchemaNode | undefined, schemas: NormalizedSpec["schemas"]): string;
/** Valor inicial de um parâmetro no formulário (texto). */
declare function initialParameterValue(param: OperationParameter, schemas: NormalizedSpec["schemas"]): string;
type ParameterValues = Record<string, string>;
declare function parameterKey(param: Pick<OperationParameter, "in" | "name">): string;
/** Erros por parâmetro (obrigatório vazio, número inválido, fora do enum). */
declare function validateParameters(params: OperationParameter[], values: ParameterValues, schemas: NormalizedSpec["schemas"]): Record<string, string>;
/** Separa os valores preenchidos por local (path/query/header) para a execução. */
declare function splitParameterValues(params: OperationParameter[], values: ParameterValues): {
    path: Record<string, string>;
    query: Record<string, string>;
    headers: Record<string, string>;
};
/** `null` quando o texto é JSON válido (ou vazio); senão a mensagem de erro. */
declare function jsonError(text: string): string | null;
/** Texto curto do tipo de um schema (ex.: `string (date)`, `array<Pedido>`). */
declare function describeSchemaType(node: SchemaNode | undefined): string;

export { type ParameterValues, buildExample, describeSchemaType, initialBodyText, initialParameterValue, jsonError, parameterKey, resolveSchema, splitParameterValues, validateParameters };
