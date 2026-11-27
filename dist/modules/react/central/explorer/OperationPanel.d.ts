import * as React from 'react';
import { E as ExplorerOperation, N as NormalizedSpec, a as ExplorerExecuteResult } from '../../../../types-Dm62VkUH.js';

interface OperationPanelProps {
    operation: ExplorerOperation;
    schemas: NormalizedSpec["schemas"];
    integrationName: string;
    onOpenSchema: (name: string) => void;
    execute: (input: {
        operation: string;
        path: Record<string, string>;
        query: Record<string, string>;
        headers: Record<string, string>;
        body?: string;
    }) => Promise<ExplorerExecuteResult>;
    /** Execução bloqueada (ex.: sem URL base) — o motivo aparece no botão. */
    blockedReason?: string;
}
declare function prettyBody(body: string, contentType: string | null): string;
/**
 * Detalhe de uma operação: descrição, formulário de parâmetros gerado pelo schema, editor do
 * corpo (JSON com exemplo) e execução — com confirmação para métodos que alteram dados.
 */
declare function OperationPanel({ operation, schemas, integrationName, onOpenSchema, execute, blockedReason }: OperationPanelProps): React.JSX.Element;

export { OperationPanel, prettyBody };
