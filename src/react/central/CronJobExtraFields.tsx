"use client"

import { useState } from "react"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { OptionTabs } from "../ui/option-tabs"
import {
    CRON_JOB_SCOPE_OPTIONS,
    DEFAULT_RETENTION_HELP,
    DEFAULT_SCOPE_HELP,
    SESSION_RETENTION_DAYS_MAX,
    SESSION_RETENTION_DAYS_MIN,
    capabilityHelp,
    jobRetentionDays,
    type CronJobConfig,
    type CronJobScope,
} from "../../index"
import { useIntegrationsRegistry } from "../provider"

interface CronJobExtraFieldsProps {
    job: CronJobConfig
    onChange: (patch: Partial<CronJobConfig>) => void
    disabled?: boolean
}

/** Campos próprios de algumas rotinas internas, pelas capacidades declaradas: escopo e dias sem interação. */
export function CronJobExtraFields({ job, onChange, disabled }: CronJobExtraFieldsProps) {
    const capabilities = useIntegrationsRegistry().cronJobCapabilities(job.id)
    return (
        <>
            {capabilities.scope && (
                <div className="space-y-1.5">
                    <Label className="text-xs">Escopo</Label>
                    <OptionTabs<CronJobScope>
                        aria-label={`Escopo de ${job.label}`}
                        options={CRON_JOB_SCOPE_OPTIONS}
                        value={job.scope ?? "pending"}
                        onChange={(scope) => onChange({ scope })}
                        disabled={disabled}
                    />
                    <p className="text-xs text-muted-foreground">{capabilityHelp(capabilities.scope, DEFAULT_SCOPE_HELP)}</p>
                </div>
            )}
            {capabilities.retentionDays && <RetentionDaysField job={job} onChange={onChange} disabled={disabled} help={capabilityHelp(capabilities.retentionDays, DEFAULT_RETENTION_HELP)} />}
        </>
    )
}

/** Limita os dias à faixa aceita (vazio ou inválido = mínimo). */
export function clampRetentionDays(text: string): number {
    const n = Math.floor(Number(text) || SESSION_RETENTION_DAYS_MIN)
    return Math.min(SESSION_RETENTION_DAYS_MAX, Math.max(SESSION_RETENTION_DAYS_MIN, n))
}

/**
 * "Dias sem interação": o texto digitado fica em estado local (dá para apagar e digitar outro número);
 * só números inteiros válidos na faixa sobem durante a digitação, e o limite é aplicado ao sair do campo.
 */
function RetentionDaysField({ job, onChange, disabled, help }: CronJobExtraFieldsProps & { help: string }) {
    const saved = jobRetentionDays(job)
    // Rascunho só durante a edição; fora dela o campo mostra o valor salvo (reflete mudanças externas).
    const [draft, setDraft] = useState<string | null>(null)
    const text = draft ?? String(saved)
    return (
        <div className="space-y-1.5">
            <Label htmlFor={`cron-retention-${job.id}`} className="text-xs">
                Dias sem interação
            </Label>
            <Input
                id={`cron-retention-${job.id}`}
                type="number"
                min={SESSION_RETENTION_DAYS_MIN}
                max={SESSION_RETENTION_DAYS_MAX}
                step={1}
                className="w-full"
                value={text}
                onChange={(event) => {
                    const value = event.target.value
                    setDraft(value)
                    const n = Number(value)
                    if (value.trim() !== "" && Number.isInteger(n) && n >= SESSION_RETENTION_DAYS_MIN && n <= SESSION_RETENTION_DAYS_MAX) onChange({ retentionDays: n })
                }}
                onBlur={() => {
                    const n = clampRetentionDays(text)
                    setDraft(null)
                    if (n !== saved) onChange({ retentionDays: n })
                }}
                disabled={disabled}
            />
            <p className="text-xs text-muted-foreground">{help}</p>
        </div>
    )
}
