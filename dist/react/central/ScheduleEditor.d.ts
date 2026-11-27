import { type Schedule, type ScheduleType } from "../../core/schedule";
interface ScheduleEditorProps {
    value: Schedule;
    onChange: (value: Schedule) => void;
    disabled?: boolean;
    /**
     * Regra extra do destino (ex.: o cron UTC do Engramind, OPE-117): a mensagem aparece no lugar da
     * descrição, como os erros do próprio agendamento. As Rotinas não passam (sem restrição a mais).
     */
    validate?: (value: Schedule) => string | null;
    /** Oferece a unidade "segundos" no intervalo (só Integrações › Crons; mínimo de 10 s). */
    allowSeconds?: boolean;
}
type IntervalUnit = "seconds" | "minutes" | "hours";
/** Unidade em que o intervalo é exibido: segundos, horas (múltiplo de 60 min) ou minutos. */
export declare function intervalUnitOf(value: Schedule): IntervalUnit;
/** Monta o intervalo a partir da quantidade e da unidade (segundos com o mínimo do tick rápido). */
export declare function buildInterval(amount: number, unit: IntervalUnit): Schedule;
/** Troca de tipo preservando o horário já escolhido, quando houver. */
export declare function switchScheduleType(current: Schedule, type: ScheduleType): Schedule;
/** Controle da linha de agendamento: ocupa a largura disponível, dividida com os vizinhos. */
export declare const CONTROL = "w-full min-w-0 sm:flex-1";
/** Editor amigável de agendamento — sem expressão cron. Horários em Brasília. */
export declare function ScheduleEditor({ value, onChange, disabled, validate, allowSeconds }: ScheduleEditorProps): import("react").JSX.Element;
export {};
