import * as React from 'react';
import { Matcher } from 'react-day-picker';

interface DatePickerProps {
    value: string;
    onChange: (value: string) => void;
    disabled?: Matcher | Matcher[];
    fromDate?: Date;
    toDate?: Date;
    placeholder?: string;
    id?: string;
    className?: string;
    inputDisabled?: boolean;
}
declare function DatePicker({ value, onChange, disabled, fromDate, toDate, placeholder, id, className, inputDisabled, }: DatePickerProps): React.JSX.Element;

export { DatePicker, type DatePickerProps };
