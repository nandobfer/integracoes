import { type Schedule } from "../../core/schedule";
interface ScheduleWindowFieldsProps {
    value: Schedule;
    onChange: (value: Schedule) => void;
    disabled?: boolean;
}
/** Tira a janela do agendamento sem deixar `window: undefined` (o "Executar agora" compara por JSON). */
export declare function withoutWindow(schedule: Schedule): Schedule;
/**
 * "Limitar a uma janela de horário": desligado por padrão; ligado, mostra "Das" e "Às" (24 h, Brasília). As regras
 * (ordem, intervalo menor que 24 h, horário dentro da janela) ficam em `validateSchedule`. Intervalos em segundos não
 * têm janela.
 */
export declare function ScheduleWindowFields({ value, onChange, disabled }: ScheduleWindowFieldsProps): import("react").JSX.Element | null;
/** Minutos desde a meia-noite de Brasília, atualizados a cada 30 s (`null` no servidor e na hidratação). */
export declare function useBrasiliaMinutes(): number | null;
export {};
