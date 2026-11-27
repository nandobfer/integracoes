"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Input } from "../ui/input.js";
import { Label } from "../ui/label.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select.js";
import { Switch } from "../ui/switch.js";
import { Textarea } from "../ui/textarea.js";
import { SegmentedField } from "./SegmentedField.js";
function FieldLabel({ field, htmlFor }) {
    return (_jsxs(Label, { htmlFor: htmlFor, children: [field.label, field.required && _jsx("span", { className: "text-destructive", children: " *" }), field.unit && _jsxs("span", { className: "ml-1 text-xs font-normal text-muted-foreground", children: ["(", field.unit, ")"] })] }));
}
/** Campo público do formulário de integração, desenhado conforme o `kind` do catálogo. */
export function PublicField({ field, value, onChange, disabled }) {
    const inputId = `field-${field.key}`;
    const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
    const description = field.description && _jsx("p", { className: "text-xs text-muted-foreground", children: field.description });
    if (field.kind === "boolean") {
        return (_jsxs("div", { className: "space-y-1.5", children: [_jsx(Label, { htmlFor: inputId, children: field.label }), _jsxs("div", { className: "flex h-10 items-center gap-3", children: [_jsx(Switch, { id: inputId, checked: value === true, onCheckedChange: onChange, disabled: disabled }), field.description && _jsx("span", { className: "text-xs text-muted-foreground", children: field.description })] })] }));
    }
    if (field.kind === "segmented") {
        return _jsx(SegmentedField, { field: field, value: text, onChange: onChange, disabled: disabled });
    }
    if (field.kind === "select") {
        return (_jsxs("div", { className: "space-y-1.5", children: [_jsx(FieldLabel, { field: field, htmlFor: inputId }), _jsxs(Select, { value: text || String(field.defaultValue ?? ""), onValueChange: onChange, disabled: disabled, children: [_jsx(SelectTrigger, { id: inputId, "aria-label": field.label, children: _jsx(SelectValue, {}) }), _jsx(SelectContent, { children: (field.options ?? []).map((option) => (_jsx(SelectItem, { value: option.value, children: option.label }, option.value))) })] }), description] }));
    }
    if (field.kind === "textarea") {
        return (_jsxs("div", { className: "space-y-1.5", children: [_jsx(FieldLabel, { field: field, htmlFor: inputId }), _jsx(Textarea, { id: inputId, rows: 4, maxLength: 2000, placeholder: field.placeholder ?? (field.defaultValue !== undefined ? String(field.defaultValue) : undefined), value: text, onChange: (event) => onChange(event.target.value), disabled: disabled }), description] }));
    }
    return (_jsxs("div", { className: "space-y-1.5", children: [_jsx(FieldLabel, { field: field, htmlFor: inputId }), _jsx(Input, { id: inputId, type: field.kind === "number" ? "number" : "text", inputMode: field.kind === "number" ? "numeric" : undefined, min: field.min, max: field.max, placeholder: field.placeholder ?? (field.defaultValue !== undefined ? String(field.defaultValue) : undefined), value: text, onChange: (event) => onChange(event.target.value), disabled: disabled, className: field.kind === "url" ? "font-mono text-xs" : undefined }), description] }));
}
