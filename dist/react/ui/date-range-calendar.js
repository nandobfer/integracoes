"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from "react";
import { format, isBefore, isSameDay, isValid, parse, startOfDay } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { Button } from "./button.js";
import { Calendar } from "./calendar.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { cn } from "../lib/utils.js";
const ISO = "yyyy-MM-dd";
export function parseIsoDate(value) {
    if (!value)
        return undefined;
    const parsed = parse(value, ISO, new Date());
    return isValid(parsed) ? parsed : undefined;
}
export const toIsoDate = (value) => format(value, ISO);
const display = (value) => {
    const date = parseIsoDate(value);
    return date ? format(date, "dd/MM/yyyy") : value;
};
export function formatRangeLabel(startDate, endDate, placeholder) {
    if (!startDate && !endDate)
        return placeholder;
    if (startDate && !endDate)
        return `Desde ${display(startDate)}`;
    if (!startDate && endDate)
        return `Até ${display(endDate)}`;
    return `${display(startDate)} - ${display(endDate)}`;
}
function DateRangeCalendarImpl({ value, onChange, placeholder = "Selecionar período", className }) {
    const [open, setOpen] = React.useState(false);
    const [hoveredDate, setHoveredDate] = React.useState(undefined);
    const selectedFrom = parseIsoDate(value.startDate);
    const selectedTo = parseIsoDate(value.endDate);
    const selected = selectedFrom || selectedTo ? { from: selectedFrom, to: selectedTo } : undefined;
    const previewRange = (() => {
        if (!selectedFrom || selectedTo || !hoveredDate)
            return null;
        const start = startOfDay(selectedFrom);
        const hover = startOfDay(hoveredDate);
        if (isSameDay(hover, start))
            return null;
        return isBefore(hover, start) ? { from: hover, to: start } : { from: start, to: hover };
    })();
    const hasValue = Boolean(value.startDate || value.endDate);
    const isPreviewDate = (date) => {
        if (!previewRange || !selectedFrom)
            return false;
        const day = startOfDay(date);
        return !isSameDay(day, selectedFrom) && !isBefore(day, previewRange.from) && !isBefore(previewRange.to, day);
    };
    const handleDayClick = (date) => {
        const clickedDate = toIsoDate(date);
        const start = value.endDate ? undefined : parseIsoDate(value.startDate);
        setHoveredDate(undefined);
        if (!start) {
            onChange({ startDate: clickedDate, endDate: "" });
            return;
        }
        const next = isBefore(startOfDay(date), startOfDay(start))
            ? { startDate: clickedDate, endDate: toIsoDate(start) }
            : { startDate: value.startDate, endDate: clickedDate };
        onChange(next);
        setOpen(false);
    };
    return (_jsxs(Popover, { open: open, onOpenChange: setOpen, children: [_jsx(PopoverTrigger, { asChild: true, children: _jsxs(Button, { type: "button", variant: "outline", className: cn("h-10 w-full justify-start truncate bg-transparent px-3 text-left font-normal", !hasValue && "text-muted-foreground", className), children: [_jsx(CalendarIcon, { className: "mr-2 h-4 w-4 shrink-0" }), _jsx("span", { className: "truncate", children: formatRangeLabel(value.startDate, value.endDate, placeholder) })] }) }), _jsx(PopoverContent, { className: "w-auto p-0", align: "start", children: _jsx(Calendar, { mode: "range", selected: selected, defaultMonth: selected?.from ?? selected?.to, onDayClick: handleDayClick, onDayMouseEnter: (date) => {
                        if (value.startDate && !value.endDate)
                            setHoveredDate(date);
                    }, onDayMouseLeave: () => setHoveredDate(undefined), modifiers: { rangePreview: isPreviewDate }, modifiersClassNames: { rangePreview: "[&>button]:bg-primary/20 [&>button]:text-foreground" } }) })] }));
}
/** Memoizado como no Smart Desk: consumidores que re-renderizam não engolem cliques de navegação. */
export const DateRangeCalendar = React.memo(DateRangeCalendarImpl);
DateRangeCalendar.displayName = "DateRangeCalendar";
