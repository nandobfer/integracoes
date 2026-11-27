import * as React from 'react';

/** `HH:MM` → minutos do dia. */
declare const timeToMinutes: (hhmm: string) => number;
/** Minutos do dia → `HH:MM`. */
declare const minutesToTime: (minutes: number) => string;
/** Horários de `min` a `max` (inclusive), de `step` em `step` minutos. */
declare function buildTimeSlots(min?: string, max?: string, step?: number): string[];
interface TimeSlotListProps {
    value: string;
    onChange: (value: string) => void;
    min?: string;
    max?: string;
    /** Passo em minutos (padrão 30). */
    step?: number;
    /** Horário indisponível (ex.: fim menor ou igual ao início). */
    isDisabled?: (slot: string) => boolean;
    disabled?: boolean;
    "aria-label"?: string;
    "aria-labelledby"?: string;
    className?: string;
}
/**
 * Lista de horários do app (no lugar do `<input type="time">` nativo): opções de `step` em `step`
 * minutos, escolhida com a cor primária, rolada até a escolhida ao montar. `listbox`
 * acessível: setas, Home/End navegam entre os horários habilitados e selecionam.
 */
declare function TimeSlotList({ value, onChange, min, max, step, isDisabled, disabled, className, ...aria }: TimeSlotListProps): React.JSX.Element;

export { TimeSlotList, type TimeSlotListProps, buildTimeSlots, minutesToTime, timeToMinutes };
