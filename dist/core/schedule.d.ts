/**
 * Agendamento amigável dos crons.
 *
 * Em vez de expressões cron (`30 20 * * *`), o administrador escolhe um tipo e preenche
 * campos legíveis. Todos os horários são interpretados no fuso de Brasília, mesmo com o
 * processo rodando em `TZ=UTC` (ver `ecosystem.config.js`). Módulo puro: usado pelo
 * scheduler no servidor e pelo editor na tela.
 */
export declare const SCHEDULE_TIMEZONE = "America/Sao_Paulo";
/**
 * Janela de horário opcional: a rotina só executa entre `start` e `end` (inclusive), no horário de Brasília.
 * `end` precisa ser depois de `start` no mesmo dia (janela que atravessa a meia-noite não existe). Não vale para
 * intervalos em segundos.
 */
export interface ScheduleWindow {
    start: string;
    end: string;
}
export type Schedule = {
    type: "interval";
    minutes: number;
    window?: ScheduleWindow;
}
/** Intervalo em segundos (só Integrações › Crons, mínimo `MIN_INTERVAL_SECONDS`); rodado pelo tick rápido. */
 | {
    type: "interval";
    seconds: number;
    window?: undefined;
} | {
    type: "daily";
    time: string;
    window?: ScheduleWindow;
} | {
    type: "weekly";
    days: number[];
    time: string;
    window?: ScheduleWindow;
} | {
    type: "monthly";
    day: number;
    time: string;
    window?: ScheduleWindow;
};
export type ScheduleType = Schedule["type"];
export declare const SCHEDULE_TYPE_LABELS: Record<ScheduleType, string>;
/** Índice = `Date#getDay()` (0 = domingo). */
export declare const WEEKDAY_LABELS: readonly ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export declare const WEEKDAY_SHORT_LABELS: readonly ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
/** Limites do intervalo em segundos (o tick rápido do agendador roda a cada 10 s). */
export declare const MIN_INTERVAL_SECONDS = 10;
export declare const MAX_INTERVAL_SECONDS = 3600;
/** O agendamento é um intervalo em segundos (`{ type: "interval", seconds }`). */
export declare function isSecondsSchedule(schedule: Schedule): schedule is {
    type: "interval";
    seconds: number;
};
/** Duração do intervalo em ms; `null` quando o agendamento não é um intervalo. */
export declare function intervalMs(schedule: Schedule): number | null;
export declare function isValidTime(time: string): boolean;
/** Janela padrão ao ligar "Limitar a uma janela de horário". */
export declare const DEFAULT_SCHEDULE_WINDOW: ScheduleWindow;
/** Mensagem de erro em pt-BR, ou `null` quando o agendamento é válido. */
export declare function validateSchedule(schedule: Schedule): string | null;
/** Instante UTC que corresponde à data/hora de parede informada no fuso de Brasília. */
export declare function zonedWallTimeToDate(year: number, month: number, day: number, hour: number, minute: number): Date;
/**
 * Primeiro instante ESTRITAMENTE posterior a `from` em que o agendamento dispara.
 *
 * Intervalos são alinhados a uma grade fixa desde a época Unix, e não ao horário da última
 * execução: com várias instâncias calculando independentemente, todas chegam ao mesmo
 * `nextRunAt`, e um atraso de execução não acumula deriva.
 */
export declare function nextRunAt(schedule: Schedule, from: Date): Date;
/** A rotina tem janela e `now` (horário de Brasília) está fora dela — extremos contam como dentro. */
export declare function isOutsideWindow(schedule: Schedule, now: Date): boolean;
/** Igual a `isOutsideWindow`, com os minutos desde a meia-noite de Brasília (relógio da tela). */
export declare function isOutsideWindowAt(schedule: Schedule, brasiliaMinutes: number): boolean;
export declare function describeSchedule(schedule: Schedule): string;
/**
 * Chave estável do agendamento: quando muda, o scheduler recalcula o `nextRunAt`. Sem janela, a assinatura é a de
 * sempre (rotinas salvas não são recalculadas); com janela, ganha o sufixo `|início-fim`.
 */
export declare function scheduleSignature(schedule: Schedule): string;
