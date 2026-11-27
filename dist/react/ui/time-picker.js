"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "./button.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { TimeSlotList } from "./time-slot-list.js";
import { cn } from "../lib/utils.js";
/**
 * Seletor de horário do app, no mesmo desenho do `DatePicker` (botão + popover com `TimeSlotList`).
 * Use no lugar de `<input type="time">`.
 */
export function TimePicker({ id, value, onChange, placeholder = "Selecionar horário", disabled, className, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, ...list }) {
    const [open, setOpen] = useState(false);
    return (_jsxs(Popover, { open: open, onOpenChange: setOpen, children: [_jsx(PopoverTrigger, { asChild: true, children: _jsxs(Button, { id: id, type: "button", variant: "outline", disabled: disabled, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, className: cn("h-10 w-full justify-start px-3 text-left font-normal tabular-nums", !value && "text-muted-foreground", className), children: [_jsx(Clock, { className: "mr-2 h-4 w-4 shrink-0" }), _jsx("span", { className: "truncate", children: value || placeholder })] }) }), _jsx(PopoverContent, { className: "w-36 p-1", align: "start", children: _jsx(TimeSlotList, { ...list, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, value: value, className: "border-0", onChange: (next) => {
                        onChange(next);
                        setOpen(false);
                    } }) })] }));
}
