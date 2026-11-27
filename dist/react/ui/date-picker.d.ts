import * as React from "react";
import type { Matcher } from "react-day-picker";
export interface DatePickerProps {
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
export declare function DatePicker({ value, onChange, disabled, fromDate, toDate, placeholder, id, className, inputDisabled, }: DatePickerProps): React.JSX.Element;
