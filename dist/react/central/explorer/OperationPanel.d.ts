import { type ExplorerExecuteResult, type ExplorerOperation, type NormalizedSpec } from "../../../core/openapi/types";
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
export declare function prettyBody(body: string, contentType: string | null): string;
/**
 * Detalhe de uma operação: descrição, formulário de parâmetros gerado pelo schema, editor do
 * corpo (JSON com exemplo) e execução — com confirmação para métodos que alteram dados.
 */
export declare function OperationPanel({ operation, schemas, integrationName, onOpenSchema, execute, blockedReason }: OperationPanelProps): import("react").JSX.Element;
export {};
