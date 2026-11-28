"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Label } from "../ui/label"
import { Switch } from "../ui/switch"
import { TimePicker } from "../ui/time-picker"
import { DEFAULT_SCHEDULE_WINDOW, isSecondsSchedule, type Schedule } from "../../core/schedule"

interface ScheduleWindowFieldsProps {
    value: Schedule
    onChange: (value: Schedule) => void
    disabled?: boolean
}

const CONTROL = "w-full min-w-0 sm:flex-1"
const CONNECTOR = "shrink-0 text-sm text-muted-foreground"

/** Tira a janela do agendamento sem deixar `window: undefined` (o "Executar agora" compara por JSON). */
export function withoutWindow(schedule: Schedule): Schedule {
    const copy = { ...schedule }
    delete copy.window
    return copy
}

/**
 * "Limitar a uma janela de horário": desligado por padrão; ligado, mostra "Das" e "Às" (24 h, Brasília). As regras
 * (ordem, intervalo menor que 24 h, horário dentro da janela) ficam em `validateSchedule`. Intervalos em segundos não
 * têm janela.
 */
export function ScheduleWindowFields({ value, onChange, disabled }: ScheduleWindowFieldsProps) {
    if (isSecondsSchedule(value)) return null
    const range = value.window
    const switchId = "schedule-window-toggle"

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <Switch
                    id={switchId}
                    checked={Boolean(range)}
                    onCheckedChange={(checked) => onChange(checked ? ({ ...value, window: { ...DEFAULT_SCHEDULE_WINDOW } } as Schedule) : withoutWindow(value))}
                    disabled={disabled}
                    aria-label="Limitar a uma janela de horário"
                />
                <Label htmlFor={switchId} className="text-sm font-normal">
                    Limitar a uma janela de horário
                </Label>
            </div>
            <AnimatePresence initial={false}>
                {range && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, ease: "easeOut" }} className="overflow-hidden">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center" data-testid="schedule-window-row">
                            <span className={CONNECTOR}>Das</span>
                            <TimePicker aria-label="Das" className={CONTROL} value={range.start} onChange={(start) => onChange({ ...value, window: { ...range, start } } as Schedule)} disabled={disabled} />
                            <span className={CONNECTOR}>às</span>
                            <TimePicker aria-label="Às" className={CONTROL} value={range.end} onChange={(end) => onChange({ ...value, window: { ...range, end } } as Schedule)} disabled={disabled} />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

/** Minutos desde a meia-noite de Brasília, atualizados a cada 30 s (`null` no servidor e na hidratação). */
export function useBrasiliaMinutes(): number | null {
    const [minutes, setMinutes] = useState<number | null>(null)
    useEffect(() => {
        const read = () => {
            const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date())
            const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0) % 24
            const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0)
            setMinutes(hour * 60 + minute)
        }
        read()
        const timer = setInterval(read, 30_000)
        return () => clearInterval(timer)
    }, [])
    return minutes
}
