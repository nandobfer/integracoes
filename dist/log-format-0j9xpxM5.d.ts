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

export type { IntegrationLogLevel as I, IntegrationLogLine as a };
