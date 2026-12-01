"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "../../../../react/ui/button.js";
import { Label } from "../../../../react/ui/label.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../react/ui/select.js";
import { cn } from "../../../../react/lib/utils.js";
import { LANDING_DEVICE_KEY } from "../../document/tokens.js";
/** Controles de token (escala de espaçamento e listas fixas), com o valor por modo e o botão "Padrão". */
const DEFAULT = "__padrao__";
export const deviceLabel = (device) => (device === "desktop" ? "Desktop" : "Celular");
/** Valor no modo atual: no desktop, o `lg` (ou o herdado do celular). */
export function valueForDevice(value, device) {
    if (device === "celular")
        return { value: value.base, inherited: false };
    return value.lg !== null ? { value: value.lg, inherited: false } : { value: value.base, inherited: value.base !== null };
}
export function withDeviceValue(value, device, next) {
    return { ...value, [LANDING_DEVICE_KEY[device]]: next };
}
export function SpacingControl({ label, value, device, steps, disabled, onChange, onDefault }) {
    const id = useId();
    const current = valueForDevice(value, device);
    const px = steps.find((step) => step.token === current.value)?.px;
    return (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx(Label, { htmlFor: id, children: label }), _jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "h-6 px-2 text-xs", disabled: disabled || (value.base === null && value.lg === null), onClick: onDefault, children: [_jsx(RotateCcw, { "aria-hidden": true, className: "size-3" }), "Padr\u00E3o"] })] }), _jsxs(Select, { value: current.value ?? DEFAULT, disabled: disabled, onValueChange: (next) => onChange(withDeviceValue(value, device, next === DEFAULT ? null : next)), children: [_jsx(SelectTrigger, { id: id, "aria-describedby": `${id}-info`, children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: DEFAULT, children: "Padr\u00E3o do componente" }), steps.map((step) => (_jsxs(SelectItem, { value: step.token, children: [step.px, " px"] }, step.token)))] })] }), _jsxs("p", { id: `${id}-info`, className: "text-xs text-muted-foreground", children: [deviceLabel(device), ": ", px !== undefined ? `${px} px` : "padrão", current.inherited ? " (o mesmo do celular)" : ""] })] }));
}
/** Tamanho por token (logo, imagem, ícone...), com o valor do modo ativo e o "Padrão". */
export function SizeControl({ label, value, device, options, disabled, onChange, onDefault, hint }) {
    const id = useId();
    const current = valueForDevice(value, device);
    const chosen = options.find((option) => option.token === current.value);
    return (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx(Label, { htmlFor: id, children: `${label} · ${deviceLabel(device)}` }), _jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "h-6 px-2 text-xs", disabled: disabled || (value.base === null && value.lg === null), onClick: onDefault, children: [_jsx(RotateCcw, { "aria-hidden": true, className: "size-3" }), "Padr\u00E3o"] })] }), _jsxs(Select, { value: chosen ? chosen.token : DEFAULT, disabled: disabled, onValueChange: (next) => onChange(withDeviceValue(value, device, next === DEFAULT ? null : next)), children: [_jsx(SelectTrigger, { id: id, "aria-describedby": `${id}-info`, children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: DEFAULT, children: "Padr\u00E3o do componente" }), options.map((option) => (_jsx(SelectItem, { value: option.token, children: option.label }, option.token)))] })] }), _jsxs("p", { id: `${id}-info`, className: "text-xs text-muted-foreground", children: [deviceLabel(device), ": ", chosen ? chosen.label : "padrão", current.inherited ? " (o mesmo do celular)" : "", hint ? ` ${hint}` : ""] })] }));
}
export function OptionSelect({ label, value, options, disabled, onChange, hint }) {
    const id = useId();
    return (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: id, children: label }), _jsxs(Select, { value: value === null ? DEFAULT : String(value), disabled: disabled, onValueChange: (next) => onChange(next === DEFAULT ? null : (options.find((option) => String(option.value) === next)?.value ?? null)), children: [_jsx(SelectTrigger, { id: id, children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: DEFAULT, children: "Padr\u00E3o" }), options.map((option) => (_jsx(SelectItem, { value: String(option.value), children: option.label }, String(option.value))))] })] }), hint && _jsx("p", { className: "text-xs text-muted-foreground", children: hint })] }));
}
/** Cores da paleta do tema como amostras (só tokens: `bg-{token}`). */
export function PaletteControl({ label, value, colors, disabled, onChange }) {
    const id = useId();
    return (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx("span", { id: id, className: "text-sm font-medium leading-none", children: label }), _jsxs("div", { role: "radiogroup", "aria-labelledby": id, className: "flex flex-wrap gap-1.5", children: [_jsx("button", { type: "button", role: "radio", "aria-checked": value === null, disabled: disabled, onClick: () => onChange(null), className: cn("h-7 rounded-sm border px-2 text-xs", value === null ? "border-primary ring-2 ring-primary/40" : "border-border"), children: "Padr\u00E3o" }), colors.map((color) => (_jsx("button", { type: "button", role: "radio", "aria-checked": value === color.token, "aria-label": color.label, title: color.label, disabled: disabled, onClick: () => onChange(color.token), 
                        // Amostra pela variável do Tema do próprio token (a classe `bg-{token}` não existe no CSS do painel).
                        style: { backgroundColor: `var(--${color.token})` }, className: cn("size-7 rounded-sm border", value === color.token ? "border-primary ring-2 ring-primary/40" : "border-border") }, color.token)))] })] }));
}
