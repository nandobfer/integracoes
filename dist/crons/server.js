import { CRONS_ID } from '../chunk-5GUOBYF5.js';
import { describeSchedule } from '../chunk-J7Z7WAFM.js';
import { HEALTH_CHECK_JOB_ID } from '../chunk-ILHFZSDW.js';
import { defineIntegrationServer } from '../chunk-BOC7MDQ3.js';
import { fail } from '../chunk-T6H7PMPJ.js';
import { getIntegrationConfig } from '../chunk-6UWZWFFF.js';
import '../chunk-3XECGDTX.js';
import '../chunk-TKNWVJ6Q.js';
import '../chunk-LY27AQUQ.js';
import { runtime } from '../chunk-W2OY6UOL.js';
import '../chunk-572SWGSS.js';

// src/integrations/crons/server.ts
function defaultCronJobs() {
  return runtime().registry.cronJobs().map((declaration) => declaration.job);
}
function withBuiltInJobs(jobs) {
  const defaults = defaultCronJobs();
  if (!Array.isArray(jobs)) return defaults;
  const saved = jobs;
  const missing = defaults.filter((job) => job.kind === "internal" && !saved.some((item) => item.id === job.id));
  return missing.length ? [...saved, ...missing] : saved;
}
var createCronsTester = (routesLabel = "HTTP das rotinas") => async ({ emit }) => {
  const config = await getIntegrationConfig(CRONS_ID);
  if (!config.cronSecret) fail(`Cron secret n\xE3o configurado: as rotas ${routesLabel} recusar\xE3o toda chamada`);
  emit("success", "Cron secret configurado");
  emit("info", "Disparo: tick interno (processo persistente)");
  if (!config.schedulerEnabled) emit("warn", "Agendador desligado: nenhuma rotina ser\xE1 disparada");
  else emit("success", "Agendador ativo");
  await runtime().connect();
  const { CronJobState } = await import('../core-models-7FYCDWVG.js');
  const states = await CronJobState.find({}).lean();
  const byId = new Map(states.map((state) => [state.jobId, state]));
  let failures = 0;
  for (const job of config.jobs) {
    const state = byId.get(job.id);
    const next = state?.nextRunAt ? new Date(state.nextRunAt).toISOString() : "ainda n\xE3o agendada";
    const status = state?.lastStatus === "error" ? "erro na \xFAltima execu\xE7\xE3o" : state?.lastStatus === "ok" ? "\xFAltima execu\xE7\xE3o OK" : "sem execu\xE7\xF5es";
    if (state?.lastStatus === "error") failures++;
    emit(!job.enabled ? "info" : state?.lastStatus === "error" ? "warn" : "info", `\u2022 ${job.label}: ${job.enabled ? describeSchedule(job.schedule) : "desativada"} \u2014 ${status}; pr\xF3xima: ${next}`);
  }
  if (!config.schedulerEnabled) fail("Agendador desligado");
  return failures > 0 ? `Agendador ativo; ${failures} rotina(s) com erro na \xFAltima execu\xE7\xE3o` : "Agendador ativo e rotinas em dia";
};
var testCrons = createCronsTester();
function cronsServer(options = {}) {
  const { routesLabel, ...extension } = options;
  return defineIntegrationServer({
    id: CRONS_ID,
    tester: createCronsTester(routesLabel),
    ...extension,
    resolveValues: (values) => ({ ...values, jobs: withBuiltInJobs(values.jobs) }),
    jobs: {
      [HEALTH_CHECK_JOB_ID]: async () => {
        const { runAllIntegrationHealthChecks } = await import('../test-runner-RP6FCWCT.js');
        const results = await runAllIntegrationHealthChecks();
        const failing = Object.entries(results).filter(([, r]) => !r.ok).map(([id]) => id);
        return failing.length ? `Com falha: ${failing.join(", ")}` : "Todas as integra\xE7\xF5es OK";
      },
      ...extension.jobs ?? {}
    }
  });
}

export { createCronsTester, cronsServer, defaultCronJobs, testCrons, withBuiltInJobs };
