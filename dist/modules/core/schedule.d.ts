/**
 * Agendamento amigável dos crons.
 *
 * Em vez de expressões cron (`30 20 * * *`), o administrador escolhe um tipo e preenche
 * campos legíveis. Todos os horários são interpretados no fuso de Brasília, mesmo com o
 * processo rodando em `TZ=UTC` (ver `ecosystem.config.js`). Módulo puro: usado pelo
 * scheduler no servidor e pelo editor na tela.
 */
declare const SCHEDULE_TIMEZONE = "America/Sao_Paulo";
type Schedule = {
    type: "interval";
    minutes: number;
}
/** Intervalo em segundos (só Integrações › Crons, mínimo `MIN_INTERVAL_SECONDS`); rodado pelo tick rápido. */
 | {
    type: "interval";
    seconds: number;
} | {
    type: "daily";
    time: string;
} | {
    type: "weekly";
    days: number[];
    time: string;
} | {
    type: "monthly";
    day: number;
    time: string;
};
type ScheduleType = Schedule["type"];
declare const SCHEDULE_TYPE_LABELS: Record<ScheduleType, string>;
/** Índice = `Date#getDay()` (0 = domingo). */
declare const WEEKDAY_LABELS: readonly ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
declare const WEEKDAY_SHORT_LABELS: readonly ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
/** Limites do intervalo em segundos (o tick rápido do agendador roda a cada 10 s). */
declare const MIN_INTERVAL_SECONDS = 10;
declare const MAX_INTERVAL_SECONDS = 3600;
/** O agendamento é um intervalo em segundos (`{ type: "interval", seconds }`). */
declare function isSecondsSchedule(schedule: Schedule): schedule is {
    type: "interval";
    seconds: number;
};
/** Duração do intervalo em ms; `null` quando o agendamento não é um intervalo. */
declare function intervalMs(schedule: Schedule): number | null;
declare function isValidTime(time: string): boolean;
/** Mensagem de erro em pt-BR, ou `null` quando o agendamento é válido. */
declare function validateSchedule(schedule: Schedule): string | null;
/** Instante UTC que corresponde à data/hora de parede informada no fuso de Brasília. */
declare function zonedWallTimeToDate(year: number, month: number, day: number, hour: number, minute: number): Date;
/**
 * Primeiro instante ESTRITAMENTE posterior a `from` em que o agendamento dispara.
 *
 * Intervalos são alinhados a uma grade fixa desde a época Unix, e não ao horário da última
 * execução: com várias instâncias calculando independentemente, todas chegam ao mesmo
 * `nextRunAt`, e um atraso de execução não acumula deriva.
 */
declare function nextRunAt(schedule: Schedule, from: Date): Date;
declare function describeSchedule(schedule: Schedule): string;
/** Chave estável do agendamento: quando muda, o scheduler recalcula o `nextRunAt`. */
declare function scheduleSignature(schedule: Schedule): string;

export { MAX_INTERVAL_SECONDS, MIN_INTERVAL_SECONDS, SCHEDULE_TIMEZONE, SCHEDULE_TYPE_LABELS, type Schedule, type ScheduleType, WEEKDAY_LABELS, WEEKDAY_SHORT_LABELS, describeSchedule, intervalMs, isSecondsSchedule, isValidTime, nextRunAt, scheduleSignature, validateSchedule, zonedWallTimeToDate };
