import * as React from "react";
/**
 * Calendário de intervalo — cópia do `DeliveryDateRangePicker` do Smart Desk (dayjs → date-fns;
 * prévia na cor primária). 1º clique marca o início, 2º marca o fim e fecha; clicar antes do
 * início inverte as pontas. Valores `yyyy-MM-dd` (vazio = `""`).
 */
export interface DateRangeValue {
    startDate: string;
    endDate: string;
}
interface DateRangeCalendarProps {
    value: DateRangeValue;
    onChange: (value: DateRangeValue) => void;
    placeholder?: string;
    className?: string;
}
export declare function parseIsoDate(value: string): Date | undefined;
export declare const toIsoDate: (value: Date) => string;
export declare function formatRangeLabel(startDate: string, endDate: string, placeholder: string): string;
declare function DateRangeCalendarImpl({ value, onChange, placeholder, className }: DateRangeCalendarProps): React.JSX.Element;
/** Memoizado como no Smart Desk: consumidores que re-renderizam não engolem cliques de navegação. */
export declare const DateRangeCalendar: React.MemoExoticComponent<typeof DateRangeCalendarImpl>;
export {};
