/**
 * Formato das linhas de log das integrações. Módulo puro, compartilhado entre o
 * console do servidor e o terminal da tela, para que ambos mostrem exatamente a mesma linha.
 */
type IntegrationLogLevel = "info" | "step" | "request" | "response" | "success" | "warn" | "error";
interface IntegrationLogLine {
    integrationId: string;
    level: IntegrationLogLevel;
    message: string;
    data?: unknown;
    /** ISO 8601. */
    ts: string;
    instance?: string;
}
/** `2026-09-22 14:03:01.123` no fuso de Brasília (UTC-3, sem horário de verão desde 2019). */
declare function formatLogTimestamp(iso: string): string;
declare function stringifyLogData(data: unknown, maxLength?: number): string;
declare function formatLogLine(line: IntegrationLogLine, options?: {
    color?: boolean;
    tag?: string;
}): string;
declare const MASK = "\u2022\u2022\u2022\u2022\u2022\u2022";
/**
 * Remove segredos de qualquer estrutura antes de logar: chaves com nome sensível viram
 * `••••••`, e valores conhecidos (os segredos da integração) são substituídos onde
 * aparecerem dentro de strings — inclusive embutidos em URLs ou cabeçalhos.
 */
declare function maskSensitive(value: unknown, knownSecrets?: readonly string[], depth?: number): unknown;

export { type IntegrationLogLevel as I, MASK as M, type IntegrationLogLine as a, formatLogTimestamp as b, formatLogLine as f, maskSensitive as m, stringifyLogData as s };
