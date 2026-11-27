import { HEALTH_CHECK_JOB_ID } from './chunk-ILHFZSDW.js';
import { defineIntegration } from './chunk-572SWGSS.js';

// src/integrations/crons/index.ts
var CRONS_ID = "crons";
var HEALTH_CHECK_JOB = {
  job: { id: HEALTH_CHECK_JOB_ID, label: "Verifica\xE7\xE3o de status das integra\xE7\xF5es", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true }
};
function cronsIntegration(options = {}) {
  const { cronSecretDescription = "Bearer exigido pelas rotas HTTP das rotinas", internalBaseUrlPlaceholder = "http://127.0.0.1:3000", jobs = [], ...overrides } = options;
  return defineIntegration({
    id: CRONS_ID,
    name: "Crons",
    description: "Rotinas agendadas executadas pelo pr\xF3prio app",
    defaultEnvironment: "interno",
    streamsDebugOverPusher: true,
    publicFields: [
      { key: "schedulerEnabled", label: "Agendador ativo", description: "Desligado, nenhuma rotina \xE9 disparada", kind: "boolean", defaultValue: true },
      {
        key: "internalBaseUrl",
        label: "URL base interna",
        description: "Vazio usa http://127.0.0.1 na porta do processo",
        kind: "url",
        placeholder: internalBaseUrlPlaceholder
      },
      { key: "jobs", label: "Rotinas", kind: "cron-jobs" }
    ],
    secretFields: [{ key: "cronSecret", label: "Cron secret", description: cronSecretDescription, env: ["CRON_SECRET"], required: true }],
    cronJobs: [HEALTH_CHECK_JOB, ...jobs],
    ...overrides
  });
}

export { CRONS_ID, HEALTH_CHECK_JOB, cronsIntegration };
