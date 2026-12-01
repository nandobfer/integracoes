"use client"

import { useId } from "react"
import { RotateCcw } from "lucide-react"
import { Button } from "../../../../react/ui/button"
import { Label } from "../../../../react/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../react/ui/select"
import { cn } from "../../../../react/lib/utils"
import { LANDING_DEVICE_KEY, type LandingDevice, type LandingResponsive, type LandingSpacingStep } from "../../document/tokens"

/** Controles de token (escala de espaçamento e listas fixas), com o valor por modo e o botão "Padrão". */

const DEFAULT = "__padrao__"

export const deviceLabel = (device: LandingDevice) => (device === "desktop" ? "Desktop" : "Celular")

/** Valor no modo atual: no desktop, o `lg` (ou o herdado do celular). */
export function valueForDevice<T>(value: LandingResponsive<T>, device: LandingDevice): { value: T | null; inherited: boolean } {
    if (device === "celular") return { value: value.base, inherited: false }
    return value.lg !== null ? { value: value.lg, inherited: false } : { value: value.base, inherited: value.base !== null }
}

export function withDeviceValue<T>(value: LandingResponsive<T>, device: LandingDevice, next: T | null): LandingResponsive<T> {
    return { ...value, [LANDING_DEVICE_KEY[device]]: next }
}

export function SpacingControl({ label, value, device, steps, disabled, onChange, onDefault }: { label: string; value: LandingResponsive<string>; device: LandingDevice; steps: readonly LandingSpacingStep[]; disabled?: boolean; onChange(next: LandingResponsive<string>): void; onDefault(): void }) {
    const id = useId()
    const current = valueForDevice(value, device)
    const px = steps.find((step) => step.token === current.value)?.px
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
                <Label htmlFor={id}>{label}</Label>
                <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" disabled={disabled || (value.base === null && value.lg === null)} onClick={onDefault}>
                    <RotateCcw aria-hidden className="size-3" />
                    Padrão
                </Button>
            </div>
            <Select value={current.value ?? DEFAULT} disabled={disabled} onValueChange={(next) => onChange(withDeviceValue(value, device, next === DEFAULT ? null : next))}>
                <SelectTrigger id={id} aria-describedby={`${id}-info`}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={DEFAULT}>Padrão do componente</SelectItem>
                    {steps.map((step) => (
                        <SelectItem key={step.token} value={step.token}>
                            {step.px} px
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <p id={`${id}-info`} className="text-xs text-muted-foreground">
                {deviceLabel(device)}: {px !== undefined ? `${px} px` : "padrão"}
                {current.inherited ? " (o mesmo do celular)" : ""}
            </p>
        </div>
    )
}

/** Tamanho por token (logo, imagem, ícone...), com o valor do modo ativo e o "Padrão". */
export function SizeControl({ label, value, device, options, disabled, onChange, onDefault, hint }: { label: string; value: LandingResponsive<string>; device: LandingDevice; options: readonly { token: string; label: string }[]; disabled?: boolean; onChange(next: LandingResponsive<string>): void; onDefault(): void; hint?: string }) {
    const id = useId()
    const current = valueForDevice(value, device)
    const chosen = options.find((option) => option.token === current.value)
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
                <Label htmlFor={id}>{`${label} · ${deviceLabel(device)}`}</Label>
                <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" disabled={disabled || (value.base === null && value.lg === null)} onClick={onDefault}>
                    <RotateCcw aria-hidden className="size-3" />
                    Padrão
                </Button>
            </div>
            <Select value={chosen ? chosen.token : DEFAULT} disabled={disabled} onValueChange={(next) => onChange(withDeviceValue(value, device, next === DEFAULT ? null : next))}>
                <SelectTrigger id={id} aria-describedby={`${id}-info`}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={DEFAULT}>Padrão do componente</SelectItem>
                    {options.map((option) => (
                        <SelectItem key={option.token} value={option.token}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <p id={`${id}-info`} className="text-xs text-muted-foreground">
                {deviceLabel(device)}: {chosen ? chosen.label : "padrão"}
                {current.inherited ? " (o mesmo do celular)" : ""}
                {hint ? ` ${hint}` : ""}
            </p>
        </div>
    )
}

export function OptionSelect<T extends string | number>({ label, value, options, disabled, onChange, hint }: { label: string; value: T | null; options: readonly { value: T; label: string }[]; disabled?: boolean; onChange(next: T | null): void; hint?: string }) {
    const id = useId()
    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={id}>{label}</Label>
            <Select value={value === null ? DEFAULT : String(value)} disabled={disabled} onValueChange={(next) => onChange(next === DEFAULT ? null : (options.find((option) => String(option.value) === next)?.value ?? null))}>
                <SelectTrigger id={id}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={DEFAULT}>Padrão</SelectItem>
                    {options.map((option) => (
                        <SelectItem key={String(option.value)} value={String(option.value)}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
    )
}

/** Cores da paleta do tema como amostras (só tokens: `bg-{token}`). */
export function PaletteControl({ label, value, colors, disabled, onChange }: { label: string; value: string | null; colors: readonly { token: string; label: string }[]; disabled?: boolean; onChange(next: string | null): void }) {
    const id = useId()
    return (
        <div className="flex flex-col gap-1.5">
            <span id={id} className="text-sm font-medium leading-none">
                {label}
            </span>
            <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-1.5">
                <button type="button" role="radio" aria-checked={value === null} disabled={disabled} onClick={() => onChange(null)} className={cn("h-7 rounded-sm border px-2 text-xs", value === null ? "border-primary ring-2 ring-primary/40" : "border-border")}>
                    Padrão
                </button>
                {colors.map((color) => (
                    <button
                        key={color.token}
                        type="button"
                        role="radio"
                        aria-checked={value === color.token}
                        aria-label={color.label}
                        title={color.label}
                        disabled={disabled}
                        onClick={() => onChange(color.token)}
                        // Amostra pela variável do Tema do próprio token (a classe `bg-{token}` não existe no CSS do painel).
                        style={{ backgroundColor: `var(--${color.token})` }}
                        className={cn("size-7 rounded-sm border", value === color.token ? "border-primary ring-2 ring-primary/40" : "border-border")}
                    />
                ))}
            </div>
        </div>
    )
}
