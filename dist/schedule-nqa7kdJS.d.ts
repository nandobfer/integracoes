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

export type { Schedule as S, ScheduleType as a };
