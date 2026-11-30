"use client"

import { useEffect, useId } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { LayoutTemplate, Sparkles } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import type { ApiResponse } from "../../../core/api-types"
import { apiErrorMessage, integrationsApi, unwrapApi } from "../../../react/runtime"
import { Button } from "../../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../react/ui/card"
import { Input } from "../../../react/ui/input"
import { Label } from "../../../react/ui/label"
import { Skeleton } from "../../../react/ui/skeleton"
import { Switch } from "../../../react/ui/switch"
import { Textarea } from "../../../react/ui/textarea"
import { ProviderModelCard } from "../../ia/features/ai/components/shared/ProviderModelCard"
import { TemperatureInput } from "../../ia/features/ai/components/TemperatureInput"
import { useAiProviderStatuses } from "../../ia/features/ai/hooks/useAi"
import type { AiHubTab, AiHubTabProps } from "../../ia/features/ai/components/AiEditorForm"
import { LANDING_AI_AGENTS, landingAiAgentSettingsSchema, type LandingAiAgentKind, type LandingAiAgentSettings, type LandingAiAgentSettingsDto } from "../editor-contract"

/**
 * Abas dos agentes da página de apresentação em Integrações › Agentes: ligar, provedor e modelo (com reservas),
 * amostragem e instruções extras. Lidas e gravadas pelas rotas `landing-agents/:tipo` (auditadas pelo core de IA).
 */

const KEY = (kind: LandingAiAgentKind) => ["landing-agents", kind] as const
const PATH = (kind: LandingAiAgentKind) => `/integrations/landing-agents/${kind}`

function AgentTab({ kind, onDirtyChange }: AiHubTabProps & { kind: LandingAiAgentKind }) {
    const agent = LANDING_AI_AGENTS[kind]
    const client = useQueryClient()
    const ids = useId()
    const query = useQuery({ queryKey: KEY(kind), queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<LandingAiAgentSettingsDto>>(PATH(kind))).data) })
    const { providers } = useAiProviderStatuses()
    const form = useForm<LandingAiAgentSettings>({ resolver: zodResolver(landingAiAgentSettingsSchema), values: query.data?.settings })
    const dirty = form.formState.isDirty
    useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])
    const save = useMutation({
        mutationFn: async (values: LandingAiAgentSettings) => unwrapApi((await integrationsApi().put<ApiResponse<LandingAiAgentSettingsDto>>(PATH(kind), values)).data),
        onSuccess: (data) => {
            client.setQueryData(KEY(kind), data)
            form.reset(data.settings)
            toast.success(`${agent.label}: configuração salva`)
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível salvar a configuração.")),
    })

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
        <form className="flex flex-col gap-4" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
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
                    <p className={`text-xs ${query.data.disponivel ? "text-muted-foreground" : "text-warning"}`}>{query.data.disponivel ? "Disponível no editor da página de apresentação." : query.data.motivo}</p>
                </CardContent>
            </Card>
            <ProviderModelCard form={form} providers={providers} idPrefix={`landing-${kind}`} fallbacksName="fallbacks" />
            <Card>
                <CardHeader>
                    <CardTitle>Geração</CardTitle>
                    <CardDescription>O formato da resposta e as regras do editor (tokens, sanitização, campos obrigatórios) são acrescentados sozinhos.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`${ids}-temp`}>Temperatura</Label>
                        <Controller control={form.control} name="temperature" render={({ field }) => <TemperatureInput id={`${ids}-temp`} value={field.value} onChange={field.onChange} />} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`${ids}-max`}>Máximo de tokens na resposta</Label>
                        <Controller control={form.control} name="maxOutputTokens" render={({ field }) => <Input id={`${ids}-max`} type="number" min={256} max={64000} placeholder="Padrão do modelo" value={field.value ?? ""} onChange={(event) => field.onChange(event.target.value ? Number(event.target.value) : null)} />} />
                    </div>
                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                        <Label htmlFor={`${ids}-inst`}>Instruções extras</Label>
                        <Textarea id={`${ids}-inst`} rows={6} maxLength={4000} placeholder="Ex.: tom próximo e profissional; nunca use superlativos." aria-invalid={Boolean(form.formState.errors.instrucoes)} {...form.register("instrucoes")} />
                        {form.formState.errors.instrucoes && <p className="text-xs text-destructive">{form.formState.errors.instrucoes.message}</p>}
                    </div>
                </CardContent>
            </Card>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={!dirty || save.isPending} onClick={() => form.reset(query.data.settings)}>
                    Desfazer
                </Button>
                <Button type="submit" disabled={!dirty || save.isPending}>
                    Salvar
                </Button>
            </div>
        </form>
    )
}

const BlockDesignerTab = (props: AiHubTabProps) => <AgentTab {...props} kind="bloco" />
const PageDesignerTab = (props: AiHubTabProps) => <AgentTab {...props} kind="pagina" />

/** Abas do hub "Agentes" para os dois agentes da página de apresentação. */
export function landingAiAgentTabs(): AiHubTab[] {
    return [
        { id: "designer-de-bloco", label: LANDING_AI_AGENTS.bloco.label, icon: Sparkles, component: BlockDesignerTab },
        { id: "designer-da-pagina", label: LANDING_AI_AGENTS.pagina.label, icon: LayoutTemplate, component: PageDesignerTab },
    ]
}
