"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { format, subDays, subMonths } from "date-fns";
import { Calendar, CalendarDays, CalendarRange, Sparkles } from "lucide-react";
import { Button } from "./button.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { cn } from "../lib/utils.js";
import { DateRangeCalendar, formatRangeLabel } from "./date-range-calendar.js";
const iso = (date) => format(date, "yyyy-MM-dd");
/** Atalho "últimos N dias" (de hoje − N até hoje). */
export const lastDaysPreset = (days, label = `Últimos ${days} dias`, icon = CalendarDays) => ({
    key: `last-${days}d`,
    label,
    icon,
    getRange: () => ({ startDate: iso(subDays(new Date(), days)), endDate: iso(new Date()) }),
});
export const DATE_PRESET = {
    today: { key: "today", label: "Hoje", icon: Sparkles, getRange: () => ({ startDate: iso(new Date()), endDate: iso(new Date()) }) },
    week: lastDaysPreset(7, "Última semana", CalendarDays),
    month: {
        key: "month",
        label: "Último mês",
        icon: CalendarRange,
        getRange: () => ({ startDate: iso(subMonths(new Date(), 1)), endDate: iso(new Date()) }),
    },
};
export const DEFAULT_DATE_PRESETS = [DATE_PRESET.today, DATE_PRESET.week, DATE_PRESET.month];
const isPresetActive = (preset, value) => {
    const range = preset.getRange();
    return value.startDate === range.startDate && value.endDate === range.endDate;
};
export function PresetDateRangeFilter({ startDate, endDate, onChange, emptyLabel = "Selecionar período", presets = DEFAULT_DATE_PRESETS, className }) {
    const hasValue = Boolean(startDate || endDate);
    return (_jsxs(Popover, { children: [_jsx(PopoverTrigger, { asChild: true, children: _jsxs(Button, { type: "button", variant: "outline", className: cn("h-10 w-full justify-start truncate px-3 text-left font-normal", hasValue ? "border-primary/30 bg-primary/5 text-foreground" : "bg-transparent text-muted-foreground", className), children: [_jsx(Calendar, { className: cn("mr-2 h-4 w-4 shrink-0", hasValue ? "text-primary" : "opacity-40"), "aria-hidden": true }), _jsx("span", { className: "truncate text-sm", children: formatRangeLabel(startDate, endDate, emptyLabel) })] }) }), _jsxs(PopoverContent, { className: "w-[340px] overflow-hidden p-0", align: "start", children: [_jsxs("div", { className: "space-y-2 p-3", children: [_jsx("p", { className: "px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground", children: "Per\u00EDodo personalizado" }), _jsx(DateRangeCalendar, { value: { startDate, endDate }, onChange: onChange, placeholder: "Selecionar per\u00EDodo" })] }), (presets.length > 0 || hasValue) && _jsx("div", { className: "mx-3 h-px bg-border" }), _jsxs("div", { className: "space-y-2 p-3", children: [presets.length > 0 && (_jsxs(_Fragment, { children: [_jsx("p", { className: "px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground", children: "Atalhos" }), _jsx("div", { className: "grid grid-cols-3 gap-2", children: presets.map((preset) => {
                                            const active = isPresetActive(preset, { startDate, endDate });
                                            const Icon = preset.icon;
                                            return (_jsxs("button", { type: "button", "aria-pressed": active, onClick: () => onChange(preset.getRange()), className: cn("flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs transition-all", active
                                                    ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                                                    : "border-border text-muted-foreground hover:border-primary/30 hover:bg-primary/5 hover:text-foreground"), children: [_jsx(Icon, { size: 15, className: active ? "opacity-90" : "opacity-50", "aria-hidden": true }), _jsx("span", { className: cn("text-center font-medium leading-none", active && "font-semibold"), children: preset.label })] }, preset.key));
                                        }) })] })), hasValue && (_jsx("button", { type: "button", onClick: () => onChange({ startDate: "", endDate: "" }), className: "w-full pt-0.5 text-center text-[10px] text-muted-foreground/50 transition-colors hover:text-destructive", children: "Limpar per\u00EDodo" }))] })] })] }));
}
