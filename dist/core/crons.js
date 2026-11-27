/** Dias sem interação padrão das rotinas de limpeza. */
export const DEFAULT_SESSION_RETENTION_DAYS = 30;
export const SESSION_RETENTION_DAYS_MIN = 1;
export const SESSION_RETENTION_DAYS_MAX = 3650;
/** Dias efetivos da rotina (`retentionDays` salvo ou o padrão). */
export function jobRetentionDays(job) {
    const days = job.retentionDays;
    return typeof days === "number" && Number.isInteger(days) && days >= SESSION_RETENTION_DAYS_MIN && days <= SESSION_RETENTION_DAYS_MAX ? days : DEFAULT_SESSION_RETENTION_DAYS;
}
/** Opções de escopo da rotina (`scope`). */
export const CRON_JOB_SCOPE_OPTIONS = [
    { value: "pending", label: "Só pendentes" },
    { value: "all", label: "Todas" },
];
/** Id da rotina nativa de verificação de status das integrações. */
export const HEALTH_CHECK_JOB_ID = "integrations-health-check";
export const DEFAULT_SCOPE_HELP = "“Só pendentes” processa apenas o que falta ou está desatualizado; “Todas” reprocessa todo o escopo.";
export const DEFAULT_RETENTION_HELP = "Remove o que está sem interação há esse número de dias.";
/** Texto de ajuda de uma capacidade (o declarado ou o padrão). */
export function capabilityHelp(capability, fallback) {
    return typeof capability === "object" ? capability.help : fallback;
}
