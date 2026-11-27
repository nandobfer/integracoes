import { CronJobConfig } from '../core/crons.js';
import { i as InternalJobRunner } from '../../adapter-C1RKi1R9.js';
import '../core/schedule.js';
import '../core/definition.js';
import '../core/fields.js';
import '../core/registry.js';
import './secret-box.js';
import './tester.js';
import '../core/log-format.js';
import './store-types.js';

/**
 * Agendador interno dos crons.
 *
 * Um tick por minuto em CADA instância (processo Node). Para cada rotina ativa, a instância tenta
 * reivindicar atomicamente o lease no Mongo (`nextRunAt <= agora` e sem lease vigente);
 * somente quem vence executa. O `nextRunAt` já é avançado na reivindicação, então uma
 * execução lenta ou que falha não dispara de novo no minuto seguinte.
 *
 * Rotinas com intervalo em **segundos** (`{ type: "interval", seconds }`, ex.: recursos do servidor)
 * ficam fora desse tick: rodam no **tick rápido** (`runFastSchedulerTick`, a cada 10 s), com o mesmo
 * lease no Mongo, porém curto, e sem os ganchos pesados do tick de minuto.
 *
 * Numa instância com `isSchedulerDisabled()` (ex.: prévia que divide o banco com a original) o
 * agendador automático fica desligado: o tick periódico não inicia e os ticks (inclusive o sob demanda)
 * devolvem `skipped: "preview"`. Só o disparo manual ("Executar agora", `runJobNow`) roda.
 */
declare const SCHEDULER_TICK_MS = 60000;
/** Tick rápido das rotinas em segundos (o menor intervalo aceito é igual a ele). */
declare const FAST_SCHEDULER_TICK_MS = 10000;
/** Lease máximo de uma execução. Passado o prazo, outra instância pode assumir. */
declare const JOB_LEASE_MS: number;
/** Lease das rotinas em segundos: uma leitura travada não segura a rotina por 15 min. */
declare const FAST_JOB_LEASE_MS = 60000;

/** Registra (ou troca) o executor de uma rotina interna. Os adaptadores declaram os seus em `jobs`. */
declare function registerInternalJob(id: string, runner: InternalJobRunner): void;
/**
 * Instante de referência do tick para (re)calcular `nextRunAt`: 1 ms antes do minuto atual.
 * O tick roda em hh:mm:01, então calcular "a partir de agora" pularia a rotina agendada para
 * o próprio minuto (edição para 08:51 processada às 08:51:01 cairia em amanhã). Não há
 * execução dupla: quem reivindica já avança `nextRunAt` a partir do instante real.
 */
declare function tickReference(now: Date, step?: number): Date;
/**
 * Garante UM documento de estado por rotina e recalcula `nextRunAt` quando o agendamento foi
 * editado (em outra instância, ou antes de o salvamento recalcular).
 *
 * São duas operações de propósito: o upsert só cria (`$setOnInsert`) e o recálculo nunca faz
 * upsert. Um único upsert filtrando por `scheduleSignature: { $ne }` insere um documento novo
 * a cada tick quando o agendamento NÃO mudou. Corrida entre instâncias no upsert gera E11000
 * (índice único de `jobId`) — inofensivo, outra já criou.
 */
declare function syncJobState(job: CronJobConfig, now: Date): Promise<void>;
/**
 * Recalcula já o `nextRunAt` das rotinas indicadas, a partir de `now` (instante do
 * salvamento). Chamado por `updateIntegration("crons")` para que a próxima execução reflita
 * a edição na hora — sem esperar o tick — e para que uma rotina religada não dispare de
 * imediato por um `nextRunAt` antigo. Uma execução em andamento não é afetada: o lease e o
 * `finishJob` não dependem de `nextRunAt`.
 */
declare function rescheduleJobs(jobs: CronJobConfig[], now?: Date): Promise<void>;
declare class CronJobRunError extends Error {
    readonly status: 404 | 409;
    constructor(message: string, status: 404 | 409);
}
interface ManualRunResult {
    ok: boolean;
    message: string;
    durationMs: number;
}
/**
 * "Executar agora": executa uma rotina SALVA imediatamente, sem esperar o agendamento.
 *
 * Reivindica só o lease (nunca `nextRunAt`): a próxima execução agendada não muda. Com o lease
 * ocupado (execução em andamento em qualquer instância) recusa com 409. Funciona com a rotina
 * desativada e com o agendador desligado — a execução manual independe do agendamento.
 * Falha da rotina não lança: volta `ok: false` e fica gravada no estado, como no tick.
 */
declare function runJobNow(jobId: string, now?: Date): Promise<ManualRunResult>;
interface TickResult {
    skipped?: "disabled" | "preview";
    executed: string[];
}
declare function runSchedulerTick(now?: Date): Promise<TickResult>;
/**
 * Tick rápido (a cada `FAST_SCHEDULER_TICK_MS`): só as rotinas ativas com intervalo em segundos. Mesmo
 * lease do tick de minuto (no máximo uma execução entre instâncias), sem os ganchos do tick de minuto.
 */
declare function runFastSchedulerTick(now?: Date): Promise<TickResult>;
/**
 * Registra os executores das rotinas internas declaradas pelos adaptadores (`jobs`). Idempotente.
 * Chamado pelo tick periódico (`startCronScheduler`) e pelo disparo sob demanda.
 */
declare function registerBuiltInJobs(): void;
/** Inicia o tick periódico. Idempotente; chamado em `instrumentation.ts`. */
declare function startCronScheduler(): void;

export { CronJobRunError, FAST_JOB_LEASE_MS, FAST_SCHEDULER_TICK_MS, InternalJobRunner, JOB_LEASE_MS, type ManualRunResult, SCHEDULER_TICK_MS, type TickResult, registerBuiltInJobs, registerInternalJob, rescheduleJobs, runFastSchedulerTick, runJobNow, runSchedulerTick, startCronScheduler, syncJobState, tickReference };
