import type { NormalizedSpec, OperationParameter, SchemaNode } from "./types";
export declare function resolveSchema(node: SchemaNode | undefined, schemas: NormalizedSpec["schemas"]): SchemaNode | undefined;
/**
 * Exemplo para um schema: `example` → `default` → primeiro `enum` → gerado pelo tipo. Campos
 * `readOnly` ficam fora (não se enviam). Refs circulares param na profundidade máxima.
 */
export declare function buildExample(node: SchemaNode | undefined, schemas: NormalizedSpec["schemas"], depth?: number, seen?: ReadonlySet<string>): unknown;
/** Corpo inicial do editor: exemplo declarado na operação ou gerado pelo schema. */
export declare function initialBodyText(example: unknown, schema: SchemaNode | undefined, schemas: NormalizedSpec["schemas"]): string;
/** Valor inicial de um parâmetro no formulário (texto). */
export declare function initialParameterValue(param: OperationParameter, schemas: NormalizedSpec["schemas"]): string;
export type ParameterValues = Record<string, string>;
export declare function parameterKey(param: Pick<OperationParameter, "in" | "name">): string;
/** Erros por parâmetro (obrigatório vazio, número inválido, fora do enum). */
export declare function validateParameters(params: OperationParameter[], values: ParameterValues, schemas: NormalizedSpec["schemas"]): Record<string, string>;
/** Separa os valores preenchidos por local (path/query/header) para a execução. */
export declare function splitParameterValues(params: OperationParameter[], values: ParameterValues): {
    path: Record<string, string>;
    query: Record<string, string>;
    headers: Record<string, string>;
};
/** `null` quando o texto é JSON válido (ou vazio); senão a mensagem de erro. */
export declare function jsonError(text: string): string | null;
/** Texto curto do tipo de um schema (ex.: `string (date)`, `array<Pedido>`). */
export declare function describeSchemaType(node: SchemaNode | undefined): string;
