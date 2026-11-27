"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { Input } from "../ui/input.js";
import { Label } from "../ui/label.js";
import { OptionTabs } from "../ui/option-tabs.js";
import { CRON_JOB_SCOPE_OPTIONS, DEFAULT_RETENTION_HELP, DEFAULT_SCOPE_HELP, SESSION_RETENTION_DAYS_MAX, SESSION_RETENTION_DAYS_MIN, capabilityHelp, jobRetentionDays, } from "../../index.js";
import { useIntegrationsRegistry } from "../provider.js";
/** Campos próprios de algumas rotinas internas, pelas capacidades declaradas: escopo e dias sem interação. */
export function CronJobExtraFields({ job, onChange, disabled }) {
    const capabilities = useIntegrationsRegistry().cronJobCapabilities(job.id);
    return (_jsxs(_Fragment, { children: [capabilities.scope && (_jsxs("div", { className: "space-y-1.5", children: [_jsx(Label, { className: "text-xs", children: "Escopo" }), _jsx(OptionTabs, { "aria-label": `Escopo de ${job.label}`, options: CRON_JOB_SCOPE_OPTIONS, value: job.scope ?? "pending", onChange: (scope) => onChange({ scope }), disabled: disabled }), _jsx("p", { className: "text-xs text-muted-foreground", children: capabilityHelp(capabilities.scope, DEFAULT_SCOPE_HELP) })] })), capabilities.retentionDays && _jsx(RetentionDaysField, { job: job, onChange: onChange, disabled: disabled, help: capabilityHelp(capabilities.retentionDays, DEFAULT_RETENTION_HELP) })] }));
}
/** Limita os dias à faixa aceita (vazio ou inválido = mínimo). */
export function clampRetentionDays(text) {
    const n = Math.floor(Number(text) || SESSION_RETENTION_DAYS_MIN);
    return Math.min(SESSION_RETENTION_DAYS_MAX, Math.max(SESSION_RETENTION_DAYS_MIN, n));
}
/**
 * "Dias sem interação": o texto digitado fica em estado local (dá para apagar e digitar outro número);
 * só números inteiros válidos na faixa sobem durante a digitação, e o limite é aplicado ao sair do campo.
 */
function RetentionDaysField({ job, onChange, disabled, help }) {
    const saved = jobRetentionDays(job);
    // Rascunho só durante a edição; fora dela o campo mostra o valor salvo (reflete mudanças externas).
    const [draft, setDraft] = useState(null);
    const text = draft ?? String(saved);
    return (_jsxs("div", { className: "space-y-1.5", children: [_jsx(Label, { htmlFor: `cron-retention-${job.id}`, className: "text-xs", children: "Dias sem intera\u00E7\u00E3o" }), _jsx(Input, { id: `cron-retention-${job.id}`, type: "number", min: SESSION_RETENTION_DAYS_MIN, max: SESSION_RETENTION_DAYS_MAX, step: 1, className: "w-full", value: text, onChange: (event) => {
                    const value = event.target.value;
                    setDraft(value);
                    const n = Number(value);
                    if (value.trim() !== "" && Number.isInteger(n) && n >= SESSION_RETENTION_DAYS_MIN && n <= SESSION_RETENTION_DAYS_MAX)
                        onChange({ retentionDays: n });
                }, onBlur: () => {
                    const n = clampRetentionDays(text);
                    setDraft(null);
                    if (n !== saved)
                        onChange({ retentionDays: n });
                }, disabled: disabled }), _jsx("p", { className: "text-xs text-muted-foreground", children: help })] }));
}
