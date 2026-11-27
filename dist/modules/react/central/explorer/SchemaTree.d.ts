import * as React from 'react';
import { S as SchemaNode, N as NormalizedSpec } from '../../../../types-Dm62VkUH.js';

interface SchemaTreeProps {
    node: SchemaNode | undefined;
    schemas: NormalizedSpec["schemas"];
    /** Navega para um schema nomeado (aba Schemas). */
    onOpenRef?: (name: string) => void;
    /** Profundidade inicial expandida. */
    defaultDepth?: number;
}
/** Árvore de um schema (tipo, obrigatórios, enum, formato, descrição), expandindo `$ref` sob demanda. */
declare function SchemaTree({ node, schemas, onOpenRef, defaultDepth }: SchemaTreeProps): React.JSX.Element;

export { SchemaTree };
