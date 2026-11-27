import { scheduleSignature, nextRunAt, validateSchedule, isSecondsSchedule } from './chunk-IBDQQWD7.js';
import { integrationDebug } from './chunk-F4GPHRGW.js';
import { CRONS_INTEGRATION_ID, getIntegrationConfig, getInternalBaseUrl } from './chunk-62TZ7HHC.js';
import { runtime } from './chunk-2TOXMUPB.js';

// src/server/scheduler.ts
var SCHEDULER_TICK_MS = 6e4;
var FAST_SCHEDULER_TICK_MS = 1e4;
var JOB_LEASE_MS = 15 * 6e4;
var FAST_JOB_LEASE_MS = 6e4;
var leaseMsFor = (job) => isSecondsSchedule(job.schedule) ? FAST_JOB_LEASE_MS : JOB_LEASE_MS;
var tickStepFor = (job) => isSecondsSchedule(job.schedule) ? FAST_SCHEDULER_TICK_MS : SCHEDULER_TICK_MS;
var HTTP_JOB_TIMEOUT_MS = 10 * 6e4;
var instance = () => runtime().instanceId ?? `pid-${process.pid}`;
var dbg = integrationDebug(CRONS_INTEGRATION_ID);
var logger = {
  info: (obj, msg) => runtime().logger.info(obj, msg),
  error: (obj, msg) => runtime().logger.error(obj, msg)
};
var cronsConfig = () => getIntegrationConfig(CRONS_INTEGRATION_ID);
async function cronStates() {
  await runtime().connect();
  return (await import('./modules/mongoose/core-models.js')).CronJobState;
}
var internalRunners = /* @__PURE__ */ new Map();
function runnerFor(id) {
  const registered = internalRunners.get(id);
  if (registered) return registered;
  for (const adapter of runtime().adapters) {
    const runner = adapter.jobs?.[id];
    if (runner) return runner;
  }
  return void 0;
}
function registerInternalJob(id, runner) {
  internalRunners.set(id, runner);
}
function schedulerDisabled() {
  return runtime().isSchedulerDisabled?.() === true;
}
async function runHttpJob(job, cronSecret) {
  if (!job.path) throw new Error("Rotina HTTP sem caminho configurado");
  if (!cronSecret) throw new Error("Cron secret n\xE3o configurado");
  const url = `${await getInternalBaseUrl()}${job.path}`;
  dbg.request(`${job.label}: POST ${url}`);
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${cronSecret}` },
    cache: "no-store",
    signal: AbortSignal.timeout(HTTP_JOB_TIMEOUT_MS)
  });
  const text = await res.text().catch(() => "");
  dbg.response(`${job.label}: HTTP ${res.status}`, { body: text.slice(0, 1e3) });
  if (!res.ok) throw new Error(`HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`);
  return `HTTP ${res.status}`;
}
async function executeJob(job, cronSecret) {
  if (job.kind === "internal") {
    const runner = runnerFor(job.id);
    if (!runner) throw new Error(`Rotina interna "${job.id}" n\xE3o registrada`);
    return await runner(job) ?? "OK";
  }
  return runHttpJob(job, cronSecret);
}
function tickReference(now, step = SCHEDULER_TICK_MS) {
  return new Date(Math.floor(now.getTime() / step) * step - 1);
}
async function syncJobState(job, now) {
  const CronJobState = await cronStates();
  const signature = scheduleSignature(job.schedule);
  const reference = tickReference(now, tickStepFor(job));
  try {
    await CronJobState.updateOne(
      { jobId: job.id },
      // `jobId` entra no documento criado pela igualdade do filtro.
      { $setOnInsert: { scheduleSignature: signature, nextRunAt: nextRunAt(job.schedule, reference) } },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11e3) throw error;
  }
  const changed = await CronJobState.updateOne(
    { jobId: job.id, scheduleSignature: { $ne: signature } },
    { $set: { scheduleSignature: signature, nextRunAt: nextRunAt(job.schedule, reference) } }
  );
  if (changed.modifiedCount > 0) {
    dbg.step(`Agendamento de "${job.label}" alterado: pr\xF3xima em ${nextRunAt(job.schedule, reference).toISOString()}`);
  }
}
async function rescheduleJobs(jobs, now = /* @__PURE__ */ new Date()) {
  const CronJobState = await cronStates();
  for (const job of jobs) {
    if (validateSchedule(job.schedule)) continue;
    const next = nextRunAt(job.schedule, now);
    try {
      await CronJobState.updateOne(
        { jobId: job.id },
        { $set: { scheduleSignature: scheduleSignature(job.schedule), nextRunAt: next } },
        { upsert: true }
      );
    } catch (error) {
      if (error.code !== 11e3) throw error;
    }
    dbg.step(`Agendamento de "${job.label}" recalculado: pr\xF3xima em ${next.toISOString()}`);
  }
}
async function claimJob(job, now) {
  const CronJobState = await cronStates();
  const claimed = await CronJobState.findOneAndUpdate(
    {
      jobId: job.id,
      nextRunAt: { $lte: now },
      $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }]
    },
    {
      $set: {
        lockedUntil: new Date(now.getTime() + leaseMsFor(job)),
        lockedBy: instance(),
        lastRunAt: now,
        nextRunAt: nextRunAt(job.schedule, now)
      }
    },
    { new: true }
  );
  return claimed !== null;
}
async function finishJob(jobId, status, startedAt, error) {
  const CronJobState = await cronStates();
  await CronJobState.updateOne(
    { jobId, lockedBy: instance() },
    {
      $set: {
        lockedUntil: null,
        lockedBy: null,
        lastFinishedAt: /* @__PURE__ */ new Date(),
        lastStatus: status,
        lastError: error ? error.slice(0, 1e3) : null,
        lastDurationMs: Date.now() - startedAt
      }
    }
  );
}
var CronJobRunError = class extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
    this.name = "CronJobRunError";
  }
  status;
};
async function runJobNow(jobId, now = /* @__PURE__ */ new Date()) {
  const config = await cronsConfig();
  const job = config.jobs.find((candidate) => candidate.id === jobId);
  if (!job) throw new CronJobRunError("Rotina n\xE3o encontrada. Salve as altera\xE7\xF5es antes de executar.", 404);
  registerBuiltInJobs();
  const CronJobState = await cronStates();
  try {
    await CronJobState.updateOne(
      { jobId: job.id },
      {
        $setOnInsert: {
          scheduleSignature: scheduleSignature(job.schedule),
          // Agendamento inválido é ignorado pelo tick; só precisa de um valor (campo obrigatório).
          nextRunAt: validateSchedule(job.schedule) ? now : nextRunAt(job.schedule, now)
        }
      },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11e3) throw error;
  }
  const claimed = await CronJobState.findOneAndUpdate(
    { jobId: job.id, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] },
    { $set: { lockedUntil: new Date(now.getTime() + leaseMsFor(job)), lockedBy: instance(), lastRunAt: now } },
    { new: true }
  );
  if (!claimed) throw new CronJobRunError(`A rotina "${job.label}" j\xE1 est\xE1 em execu\xE7\xE3o.`, 409);
  const startedAt = Date.now();
  dbg.step(`[manual] Executando "${job.label}"`, { jobId: job.id, instance: instance() });
  try {
    const message = await executeJob(job, config.cronSecret);
    await finishJob(job.id, "ok", startedAt);
    dbg.success(`[manual] "${job.label}" conclu\xEDda em ${Date.now() - startedAt} ms`, { message });
    return { ok: true, message, durationMs: Date.now() - startedAt };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await finishJob(job.id, "error", startedAt, message);
    dbg.error(`[manual] "${job.label}" falhou`, error);
    logger.error({ err: error, jobId: job.id }, "[scheduler] Execu\xE7\xE3o manual de rotina falhou");
    return { ok: false, message, durationMs: Date.now() - startedAt };
  }
}
async function runDueJob(job, now, cronSecret) {
  await syncJobState(job, now);
  if (!await claimJob(job, now)) return false;
  const startedAt = Date.now();
  const quiet = isSecondsSchedule(job.schedule);
  if (!quiet) dbg.step(`Executando "${job.label}"`, { jobId: job.id, instance: instance() });
  try {
    const message = await executeJob(job, cronSecret);
    await finishJob(job.id, "ok", startedAt);
    if (!quiet) dbg.success(`"${job.label}" conclu\xEDda em ${Date.now() - startedAt} ms`, { message });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await finishJob(job.id, "error", startedAt, message);
    dbg.error(`"${job.label}" falhou`, error);
    logger.error({ err: error, jobId: job.id }, "[scheduler] Rotina agendada falhou");
  }
  return true;
}
async function runSchedulerTick(now = /* @__PURE__ */ new Date()) {
  if (schedulerDisabled()) return { skipped: "preview", executed: [] };
  const config = await cronsConfig();
  if (!config.schedulerEnabled) return { skipped: "disabled", executed: [] };
  await cronStates();
  const executed = [];
  for (const job of config.jobs) {
    if (!job.enabled || validateSchedule(job.schedule) || isSecondsSchedule(job.schedule)) continue;
    if (await runDueJob(job, now, config.cronSecret)) executed.push(job.id);
  }
  for (const hook of runtime().schedulerTickHooks ?? []) {
    try {
      await hook.run(now);
    } catch (error) {
      logger.error({ err: error }, hook.failureMessage);
    }
  }
  return { executed };
}
async function runFastSchedulerTick(now = /* @__PURE__ */ new Date()) {
  if (schedulerDisabled()) return { skipped: "preview", executed: [] };
  const config = await cronsConfig();
  if (!config.schedulerEnabled) return { skipped: "disabled", executed: [] };
  const jobs = config.jobs.filter((job) => job.enabled && isSecondsSchedule(job.schedule) && !validateSchedule(job.schedule));
  if (!jobs.length) return { executed: [] };
  await cronStates();
  const executed = [];
  for (const job of jobs) if (await runDueJob(job, now, config.cronSecret)) executed.push(job.id);
  return { executed };
}
function registerBuiltInJobs() {
  for (const adapter of runtime().adapters) {
    for (const [id, runner] of Object.entries(adapter.jobs ?? {})) {
      if (!internalRunners.has(id)) internalRunners.set(id, runner);
    }
  }
}
var started = false;
function startCronScheduler() {
  if (started) return;
  started = true;
  if (schedulerDisabled()) {
    logger.info({ instance: instance() }, "[scheduler] Agendador autom\xE1tico desligado nesta inst\xE2ncia (pr\xE9via). As rotinas rodam s\xF3 na inst\xE2ncia original");
    return;
  }
  logger.info({ instance: instance() }, "[scheduler] Agendador interno iniciado (liga/desliga em Integra\xE7\xF5es \u203A Crons)");
  registerBuiltInJobs();
  const tick = () => {
    runSchedulerTick().catch((error) => logger.error({ err: error }, "[scheduler] Falha no tick do agendador"));
  };
  const delay = SCHEDULER_TICK_MS - Date.now() % SCHEDULER_TICK_MS + 1e3;
  const first = setTimeout(() => {
    tick();
    const interval = setInterval(tick, SCHEDULER_TICK_MS);
    interval.unref?.();
  }, delay);
  first.unref?.();
  let fastRunning = false;
  const fastTick = () => {
    if (fastRunning) return;
    fastRunning = true;
    runFastSchedulerTick().catch((error) => logger.error({ err: error }, "[scheduler] Falha no tick r\xE1pido do agendador")).finally(() => {
      fastRunning = false;
    });
  };
  const fastDelay = FAST_SCHEDULER_TICK_MS - Date.now() % FAST_SCHEDULER_TICK_MS + 1e3;
  const fastFirst = setTimeout(() => {
    fastTick();
    const interval = setInterval(fastTick, FAST_SCHEDULER_TICK_MS);
    interval.unref?.();
  }, fastDelay);
  fastFirst.unref?.();
}

export { CronJobRunError, FAST_JOB_LEASE_MS, FAST_SCHEDULER_TICK_MS, JOB_LEASE_MS, SCHEDULER_TICK_MS, registerBuiltInJobs, registerInternalJob, rescheduleJobs, runFastSchedulerTick, runJobNow, runSchedulerTick, startCronScheduler, syncJobState, tickReference };
