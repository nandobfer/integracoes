"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from "react";
import { format, isValid, parse } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { Button } from "./button.js";
import { Calendar } from "./calendar.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { cn } from "../lib/utils.js";
function parseValue(value) {
    if (!value)
        return undefined;
    const parsed = parse(value, "yyyy-MM-dd", new Date());
    return isValid(parsed) ? parsed : undefined;
}
export function DatePicker({ value, onChange, disabled, fromDate, toDate, placeholder = "Selecionar data", id, className, inputDisabled, }) {
    const [open, setOpen] = React.useState(false);
    const selected = parseValue(value);
    const display = selected ? format(selected, "dd/MM/yyyy") : placeholder;
    return (_jsxs(Popover, { open: open, onOpenChange: setOpen, children: [_jsx(PopoverTrigger, { asChild: true, children: _jsxs(Button, { id: id, type: "button", variant: "outline", disabled: inputDisabled, className: cn("w-full justify-start text-left font-normal h-10 truncate px-3", !selected && "text-muted-foreground", className), children: [_jsx(CalendarIcon, { className: "mr-2 h-4 w-4 shrink-0" }), _jsx("span", { className: "truncate", children: display })] }) }), _jsx(PopoverContent, { className: "w-auto p-0", align: "start", children: _jsx(Calendar, { mode: "single", selected: selected, defaultMonth: selected ?? fromDate, startMonth: fromDate, endMonth: toDate, disabled: disabled, onSelect: (date) => {
                        if (!date)
                            return;
                        onChange(format(date, "yyyy-MM-dd"));
                        setOpen(false);
                    } }) })] }));
}
