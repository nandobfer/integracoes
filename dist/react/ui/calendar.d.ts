import * as React from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
export type CalendarProps = React.ComponentProps<typeof DayPicker>;
export declare function Calendar({ className, classNames, showOutsideDays, fixedWeeks, ...props }: CalendarProps): React.JSX.Element;
export declare namespace Calendar {
    var displayName: string;
}
