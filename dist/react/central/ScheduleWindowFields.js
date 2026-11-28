"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Label } from "../ui/label.js";
import { Switch } from "../ui/switch.js";
import { TimePicker } from "../ui/time-picker.js";
import { DEFAULT_SCHEDULE_WINDOW, isSecondsSchedule } from "../../core/schedule.js";
const CONTROL = "w-full min-w-0 sm:flex-1";
const CONNECTOR = "shrink-0 text-sm text-muted-foreground";
/** Tira a janela do agendamento sem deixar `window: undefined` (o "Executar agora" compara por JSON). */
export function withoutWindow(schedule) {
    const copy = { ...schedule };
    delete copy.window;
    return copy;
}
/**
 * "Limitar a uma janela de horário": desligado por padrão; ligado, mostra "Das" e "Às" (24 h, Brasília). As regras
 * (ordem, intervalo menor que 24 h, horário dentro da janela) ficam em `validateSchedule`. Intervalos em segundos não
 * têm janela.
 */
export function ScheduleWindowFields({ value, onChange, disabled }) {
    if (isSecondsSchedule(value))
        return null;
    const range = value.window;
    const switchId = "schedule-window-toggle";
    return (_jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Switch, { id: switchId, checked: Boolean(range), onCheckedChange: (checked) => onChange(checked ? { ...value, window: { ...DEFAULT_SCHEDULE_WINDOW } } : withoutWindow(value)), disabled: disabled, "aria-label": "Limitar a uma janela de hor\u00E1rio" }), _jsx(Label, { htmlFor: switchId, className: "text-sm font-normal", children: "Limitar a uma janela de hor\u00E1rio" })] }), _jsx(AnimatePresence, { initial: false, children: range && (_jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.2, ease: "easeOut" }, className: "overflow-hidden", children: _jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center", "data-testid": "schedule-window-row", children: [_jsx("span", { className: CONNECTOR, children: "Das" }), _jsx(TimePicker, { "aria-label": "Das", className: CONTROL, value: range.start, onChange: (start) => onChange({ ...value, window: { ...range, start } }), disabled: disabled }), _jsx("span", { className: CONNECTOR, children: "\u00E0s" }), _jsx(TimePicker, { "aria-label": "\u00C0s", className: CONTROL, value: range.end, onChange: (end) => onChange({ ...value, window: { ...range, end } }), disabled: disabled })] }) })) })] }));
}
/** Minutos desde a meia-noite de Brasília, atualizados a cada 30 s (`null` no servidor e na hidratação). */
export function useBrasiliaMinutes() {
    const [minutes, setMinutes] = useState(null);
    useEffect(() => {
        const read = () => {
            const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
            const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0) % 24;
            const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
            setMinutes(hour * 60 + minute);
        };
        read();
        const timer = setInterval(read, 30_000);
        return () => clearInterval(timer);
    }, []);
    return minutes;
}
