"use client"

import { useEffect, useId } from "react"
import type { FieldErrors } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import type { ApiResponse } from "../../../../../core/api-types"
import { apiErrorMessage, integrationsApi, unwrapApi } from "../../../../../react/runtime"
import { Button } from "../../../../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../../react/ui/card"
import { Input } from "../../../../../react/ui/input"
import { Label } from "../../../../../react/ui/label"
import { Skeleton } from "../../../../../react/ui/skeleton"
import { Switch } from "../../../../../react/ui/switch"
import { Textarea } from "../../../../../react/ui/textarea"
import { aiAgentSettingsSchema, type AiAgentSettings, type AiAgentSettingsDto } from "../../../agents/index"
import { useAiProviderStatuses } from "../hooks/useAi"
import type { AiHubTabProps } from "./AiEditorForm"
import { ProviderModelCard } from "./shared/ProviderModelCard"
import { TemperatureInput } from "./TemperatureInput"

/**
 * Aba genérica de um agente de texto em Integrações › Agentes: ligar, provedor e modelo (com reservas), amostragem e
 * instruções extras, lidas e gravadas por `GET`/`PUT` em `path` (rota do app, auditada pelo core de IA). Fica dentro do
 * `<form>` do hub: sem `<form>` próprio (aninhado, o navegador enviava o formulário sozinho; MON-4); Salvar chama o
 * `handleSubmit` direto.
 */

export interface AiAgentSettingsTabProps extends AiHubTabProps {
    agent: { label: string; role: string }
    /** Rota da configuração na API da central (ex.: `/integrations/landing-agents/bloco`). */
    path: string
    queryKey: readonly unknown[]
    /** Prefixo dos ids dos campos. */
    idPrefix: string
    /** Texto quando o agente pode ser usado (ex.: "Disponível no editor da página de apresentação."). */
    availableText: string
    /** Exemplo das instruções extras. */
    instructionsPlaceholder?: string
    /** Descrição do card "Geração". */
    generationDescription?: string
}

/** Primeira mensagem de erro da validação (campos aninhados, como as reservas, inclusive). */
export function firstErrorMessage(errors: FieldErrors): string | null {
    for (const value of Object.values(errors)) {
        if (!value || typeof value !== "object") continue
        if ("message" in value && typeof value.message === "string" && value.message) return value.message
        const nested = firstErrorMessage(value as FieldErrors)
        if (nested) return nested
    }
    return null
}

export function AiAgentSettingsTab({ agent, path, queryKey, idPrefix, availableText, instructionsPlaceholder, generationDescription, onDirtyChange }: AiAgentSettingsTabProps) {
    const client = useQueryClient()
    const ids = useId()
    const query = useQuery({ queryKey, queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<AiAgentSettingsDto>>(path)).data) })
    const { providers } = useAiProviderStatuses()
    const form = useForm<AiAgentSettings>({ resolver: zodResolver(aiAgentSettingsSchema), values: query.data?.settings })
    const dirty = form.formState.isDirty
    useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])
    const save = useMutation({
        mutationFn: async (values: AiAgentSettings) => unwrapApi((await integrationsApi().put<ApiResponse<AiAgentSettingsDto>>(path, values)).data),
        onSuccess: (data) => {
            client.setQueryData(queryKey, data)
            form.reset(data.settings)
            toast.success(`${agent.label}: configuração salva`)
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível salvar a configuração.")),
    })

    // Trocar o provedor limpa o que depende dele (modelo, variante, agente do OpenCode e reservas).
    const changeProvider = (next: string) => {
        if (next === form.getValues("provider")) return
        form.setValue("provider", next, { shouldDirty: true, shouldValidate: true })
        form.setValue("model", null, { shouldDirty: true, shouldValidate: true })
        form.setValue("variant", null, { shouldDirty: true })
        form.setValue("agent", null, { shouldDirty: true })
        form.setValue("fallbacks", [], { shouldDirty: true })
    }
    const submit = form.handleSubmit(
        (values) => save.mutate(values),
        (errors) => toast.error(firstErrorMessage(errors) ?? "Revise os campos destacados."),
    )

    if (query.isLoading) return <Skeleton className="h-96 w-full" />
    if (query.isError || !query.data)
        return (
            <div className="flex flex-col items-start gap-2">
                <p className="text-sm">Não foi possível carregar a configuração do {agent.label}.</p>
                <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
                    Tentar novamente
                </Button>
            </div>
        )

    return (
        <div className="flex flex-col gap-4">
            <Card>
                <CardHeader>
                    <CardTitle>{agent.label}</CardTitle>
                    <CardDescription>{agent.role}.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                        <Controller control={form.control} name="enabled" render={({ field }) => <Switch id={`${ids}-on`} checked={field.value} onCheckedChange={field.onChange} />} />
                        <Label htmlFor={`${ids}-on`}>Ligado</Label>
                    </div>
                    <p className={`text-xs ${query.data.disponivel ? "text-muted-foreground" : "text-warning"}`}>{query.data.disponivel ? availableText : query.data.motivo}</p>
                </CardContent>
            </Card>
            <ProviderModelCard form={form} providers={providers} onProviderChange={changeProvider} idPrefix={idPrefix} fallbacksName="fallbacks" />
            <Card>
                <CardHeader>
                    <CardTitle>Geração</CardTitle>
                    <CardDescription>{generationDescription ?? "O formato da resposta e as regras do agente são acrescentados sozinhos."}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`${ids}-temp`}>Temperatura</Label>
                        <Controller control={form.control} name="temperature" render={({ field }) => <TemperatureInput id={`${ids}-temp`} value={field.value} onChange={field.onChange} />} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`${ids}-max`}>Máximo de tokens na resposta</Label>
                        <Controller control={form.control} name="maxOutputTokens" render={({ field }) => <Input id={`${ids}-max`} type="number" min={256} max={64000} placeholder="Padrão do modelo" value={field.value ?? ""} aria-invalid={Boolean(form.formState.errors.maxOutputTokens)} onChange={(event) => field.onChange(event.target.value ? Number(event.target.value) : null)} />} />
                        {form.formState.errors.maxOutputTokens && <p className="text-xs text-destructive">{form.formState.errors.maxOutputTokens.message}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                        <Label htmlFor={`${ids}-inst`}>Instruções extras</Label>
                        <Textarea id={`${ids}-inst`} rows={6} maxLength={4000} placeholder={instructionsPlaceholder ?? "Ex.: tom próximo e profissional; nunca use superlativos."} aria-invalid={Boolean(form.formState.errors.instrucoes)} {...form.register("instrucoes")} />
                        {form.formState.errors.instrucoes && <p className="text-xs text-destructive">{form.formState.errors.instrucoes.message}</p>}
                    </div>
                </CardContent>
            </Card>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={!dirty || save.isPending} onClick={() => form.reset(query.data.settings)}>
                    Desfazer
                </Button>
                <Button type="button" disabled={!dirty || save.isPending} onClick={() => void submit()}>
                    Salvar
                </Button>
            </div>
        </div>
    )
}
