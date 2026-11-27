// src/core/crons.ts
var DEFAULT_SESSION_RETENTION_DAYS = 30;
var SESSION_RETENTION_DAYS_MIN = 1;
var SESSION_RETENTION_DAYS_MAX = 3650;
function jobRetentionDays(job) {
  const days = job.retentionDays;
  return typeof days === "number" && Number.isInteger(days) && days >= SESSION_RETENTION_DAYS_MIN && days <= SESSION_RETENTION_DAYS_MAX ? days : DEFAULT_SESSION_RETENTION_DAYS;
}
var CRON_JOB_SCOPE_OPTIONS = [
  { value: "pending", label: "S\xF3 pendentes" },
  { value: "all", label: "Todas" }
];
var HEALTH_CHECK_JOB_ID = "integrations-health-check";
var DEFAULT_SCOPE_HELP = "\u201CS\xF3 pendentes\u201D processa apenas o que falta ou est\xE1 desatualizado; \u201CTodas\u201D reprocessa todo o escopo.";
var DEFAULT_RETENTION_HELP = "Remove o que est\xE1 sem intera\xE7\xE3o h\xE1 esse n\xFAmero de dias.";
function capabilityHelp(capability, fallback) {
  return typeof capability === "object" ? capability.help : fallback;
}

export { CRON_JOB_SCOPE_OPTIONS, DEFAULT_RETENTION_HELP, DEFAULT_SCOPE_HELP, DEFAULT_SESSION_RETENTION_DAYS, HEALTH_CHECK_JOB_ID, SESSION_RETENTION_DAYS_MAX, SESSION_RETENTION_DAYS_MIN, capabilityHelp, jobRetentionDays };
