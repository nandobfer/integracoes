import { type TimeSlotListProps } from "./time-slot-list";
export interface TimePickerProps extends Omit<TimeSlotListProps, "className"> {
    id?: string;
    placeholder?: string;
    className?: string;
}
/**
 * Seletor de horário do app, no mesmo desenho do `DatePicker` (botão + popover com `TimeSlotList`).
 * Use no lugar de `<input type="time">`.
 */
export declare function TimePicker({ id, value, onChange, placeholder, disabled, className, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, ...list }: TimePickerProps): import("react").JSX.Element;
