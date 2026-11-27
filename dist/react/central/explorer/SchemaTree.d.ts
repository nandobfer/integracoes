import type { NormalizedSpec, SchemaNode } from "../../../core/openapi/types";
interface SchemaTreeProps {
    node: SchemaNode | undefined;
    schemas: NormalizedSpec["schemas"];
    /** Navega para um schema nomeado (aba Schemas). */
    onOpenRef?: (name: string) => void;
    /** Profundidade inicial expandida. */
    defaultDepth?: number;
}
/** Árvore de um schema (tipo, obrigatórios, enum, formato, descrição), expandindo `$ref` sob demanda. */
export declare function SchemaTree({ node, schemas, onOpenRef, defaultDepth }: SchemaTreeProps): import("react").JSX.Element;
export {};
