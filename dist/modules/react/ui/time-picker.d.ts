import * as React from 'react';
import { TimeSlotListProps } from './time-slot-list.js';

interface TimePickerProps extends Omit<TimeSlotListProps, "className"> {
    id?: string;
    placeholder?: string;
    className?: string;
}
/**
 * Seletor de horário do app, no mesmo desenho do `DatePicker` (botão + popover com `TimeSlotList`).
 * Use no lugar de `<input type="time">`.
 */
declare function TimePicker({ id, value, onChange, placeholder, disabled, className, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, ...list }: TimePickerProps): React.JSX.Element;

export { TimePicker, type TimePickerProps };
