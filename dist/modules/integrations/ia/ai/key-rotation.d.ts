/**
 * Rodízio das chaves em uso de um provedor de IA (OPE-179) — módulo PURO. A ordem do rodízio, quais
 * respostas contam como falha da chave (e passam para a próxima) e a mensagem quando todas falham.
 */
/** Falhas da chave (não do pedido): recusada (401/403), sem saldo (402) e limite ou cota (429). 5xx não conta. */
declare const KEY_FAILURE_STATUSES: readonly [401, 402, 403, 429];
declare function isKeyFailureStatus(status: number): boolean;
/** A lista começando na posição `cursor` (circular). */
declare function rotateFrom<T>(list: readonly T[], cursor: number): T[];
interface KeyFailure {
    name: string;
    status: number;
}
declare function keyFailureReason(status: number): string;
/** Ex.: Todas as chaves em uso do Gemini falharam: “Pessoal” (HTTP 401, chave recusada), “Trabalho” (HTTP 429, limite ou cota). */
declare function keyFailuresMessage(label: string, failures: readonly KeyFailure[]): string;

export { KEY_FAILURE_STATUSES, type KeyFailure, isKeyFailureStatus, keyFailureReason, keyFailuresMessage, rotateFrom };
