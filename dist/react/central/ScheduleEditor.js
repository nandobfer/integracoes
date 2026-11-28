"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { Input } from "../ui/input.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select.js";
import { TimePicker } from "../ui/time-picker.js";
import { cn } from "../lib/utils.js";
import { ScheduleWindowFields } from "./ScheduleWindowFields.js";
import { describeSchedule, isSecondsSchedule, MIN_INTERVAL_SECONDS, SCHEDULE_TYPE_LABELS, validateSchedule, WEEKDAY_SHORT_LABELS, } from "../../core/schedule.js";
/** Unidade em que o intervalo é exibido: segundos, horas (múltiplo de 60 min) ou minutos. */
export function intervalUnitOf(value) {
    if (isSecondsSchedule(value))
        return "seconds";
    return value.type === "interval" && value.minutes % 60 === 0 ? "hours" : "minutes";
}
/** Quantidade exibida no campo do intervalo, na unidade atual. */
function intervalAmount(value, unit) {
    if (value.type !== "interval")
        return 1;
    if (isSecondsSchedule(value))
        return value.seconds;
    return unit === "hours" ? value.minutes / 60 : value.minutes;
}
/** Monta o intervalo a partir da quantidade e da unidade (segundos com o mínimo do tick rápido). */
export function buildInterval(amount, unit) {
    const n = Math.max(1, Math.round(amount));
    if (unit === "seconds")
        return { type: "interval", seconds: Math.max(MIN_INTERVAL_SECONDS, n) };
    return { type: "interval", minutes: unit === "hours" ? n * 60 : n };
}
/** Troca de tipo preservando o horário já escolhido, quando houver. */
export function switchScheduleType(current, type) {
    const time = "time" in current ? current.time : "08:00";
    // A janela de horário acompanha a troca; sem janela, a chave não aparece.
    const range = current.window ? { window: current.window } : {};
    switch (type) {
        case "interval":
            return current.type === "interval" ? current : { type, minutes: 60, ...range };
        case "daily":
            return { type, time, ...range };
        case "weekly":
            return { type, days: current.type === "weekly" ? current.days : [1, 2, 3, 4, 5], time, ...range };
        case "monthly":
            return { type, day: current.type === "monthly" ? current.day : 1, time, ...range };
    }
}
/** Intervalo novo mantendo a janela do atual (intervalos em segundos não têm janela). */
function withRange(next, current) {
    return current.window && !isSecondsSchedule(next) ? { ...next, window: current.window } : next;
}
/** Controle da linha de agendamento: ocupa a largura disponível, dividida com os vizinhos. */
export const CONTROL = "w-full min-w-0 sm:flex-1";
const CONNECTOR = "shrink-0 text-sm text-muted-foreground";
const fieldMotion = {
    initial: { opacity: 0, height: 0 },
    animate: { opacity: 1, height: "auto" },
    exit: { opacity: 0, height: 0 },
    transition: { duration: 0.2, ease: "easeOut" },
};
/** Editor amigável de agendamento — sem expressão cron. Horários em Brasília. */
export function ScheduleEditor({ value, onChange, disabled, validate, allowSeconds = false }) {
    const error = validateSchedule(value) ?? validate?.(value) ?? null;
    const intervalUnit = intervalUnitOf(value);
    return (_jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center", "data-testid": "schedule-row", children: [_jsxs(Select, { value: value.type, onValueChange: (type) => onChange(switchScheduleType(value, type)), disabled: disabled, children: [_jsx(SelectTrigger, { className: CONTROL, "aria-label": "Frequ\u00EAncia", children: _jsx(SelectValue, {}) }), _jsx(SelectContent, { children: Object.keys(SCHEDULE_TYPE_LABELS).map((type) => (_jsx(SelectItem, { value: type, children: SCHEDULE_TYPE_LABELS[type] }, type))) })] }), value.type === "interval" && (_jsxs(_Fragment, { children: [_jsx(Input, { type: "number", min: intervalUnit === "seconds" ? MIN_INTERVAL_SECONDS : 1, className: CONTROL, "aria-label": "Intervalo", value: intervalAmount(value, intervalUnit), onChange: (event) => onChange(withRange(buildInterval(Math.floor(Number(event.target.value) || 1), intervalUnit), value)), disabled: disabled }), _jsxs(Select, { value: intervalUnit, onValueChange: (unit) => onChange(withRange(buildInterval(intervalAmount(value, intervalUnit), unit), value)), disabled: disabled, children: [_jsx(SelectTrigger, { className: CONTROL, "aria-label": "Unidade", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [(allowSeconds || intervalUnit === "seconds") && _jsx(SelectItem, { value: "seconds", children: "segundos" }), _jsx(SelectItem, { value: "minutes", children: "minutos" }), _jsx(SelectItem, { value: "hours", children: "horas" })] })] })] })), value.type === "monthly" && (_jsxs(_Fragment, { children: [_jsx("span", { className: CONNECTOR, children: "no dia" }), _jsx(Input, { type: "number", min: 1, max: 31, className: CONTROL, "aria-label": "Dia do m\u00EAs", value: value.day, onChange: (event) => onChange({ ...value, day: Math.min(31, Math.max(1, Math.floor(Number(event.target.value) || 1))) }), disabled: disabled })] })), "time" in value && (_jsxs(_Fragment, { children: [_jsx("span", { className: CONNECTOR, children: "\u00E0s" }), _jsx(TimePicker, { className: CONTROL, "aria-label": "Hor\u00E1rio", value: value.time, onChange: (time) => onChange({ ...value, time }), disabled: disabled })] }))] }), _jsx(AnimatePresence, { initial: false, children: value.type === "weekly" && (_jsx(motion.div, { ...fieldMotion, className: "overflow-hidden", children: _jsx("div", { className: "flex flex-wrap gap-1.5", role: "group", "aria-label": "Dias da semana", children: WEEKDAY_SHORT_LABELS.map((label, day) => {
                            const active = value.days.includes(day);
                            return (_jsx(motion.button, { type: "button", whileTap: { scale: 0.92 }, "aria-pressed": active, disabled: disabled, onClick: () => onChange({
                                    ...value,
                                    days: active ? value.days.filter((d) => d !== day) : [...value.days, day].sort((a, b) => a - b),
                                }), className: cn("h-8 min-w-11 rounded-full border px-3 text-xs font-medium transition-colors", active ? "border-primary bg-primary text-white" : "bg-background hover:bg-muted"), children: label }, label));
                        }) }) })) }), _jsx(ScheduleWindowFields, { value: value, onChange: onChange, disabled: disabled }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsx(motion.p, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 }, className: cn("text-xs", error ? "text-destructive" : "text-muted-foreground"), children: error ?? `${describeSchedule(value)} (horário de Brasília)` }, error ?? describeSchedule(value)) })] }));
}
