"use client"

import { useEffect, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { AlertTriangle, FileText, Info } from "lucide-react"
import { toast } from "sonner"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { ApiResponse } from "../../core/api-types"
import { integrationDebugChannel } from "../../core/definition"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { cardMotion } from "../../react/central/detail/draft"
import { EmptyState } from "../../react/feedback/EmptyState"
import { ErrorState } from "../../react/feedback/ErrorState"
import { cn } from "../../react/lib/utils"
import { useTargetProps } from "../../react/provider"
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog"
import { Badge } from "../../react/ui/badge"
import { Button } from "../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card"
import { Input } from "../../react/ui/input"
import { Label } from "../../react/ui/label"
import { Skeleton } from "../../react/ui/skeleton"
import { BILLING_EVENT_RECORDED_EVENT, PAGAMENTOS_INTEGRATION_ID, PAYMENTS_MODE_LABEL, PAYMENTS_STATUS_CHANGED_EVENT, PAYMENTS_WEBHOOK_NEEDS_HTTPS, type BillingEventDto, type PaymentsStatusDto } from "./index"

/** Chaves das consultas (o app pode invalidar as mesmas, ex.: o bloco de produtos dos planos). */
export const paymentsKeys = {
    all: ["payments-admin"] as const,
    status: () => [...paymentsKeys.all, "status"] as const,
    events: () => [...paymentsKeys.all, "events"] as const,
}

const BR_OFFSET_MS = 3 * 60 * 60 * 1000
/** "dd/mm às HH:mm" no relógio de Brasília. */
export function formatDayTime(iso: string | Date): string {
    const wall = new Date(new Date(iso).getTime() - BR_OFFSET_MS)
    return format(new Date(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate(), wall.getUTCHours(), wall.getUTCMinutes()), "dd/MM 'às' HH:mm", { locale: ptBR })
}

export function usePaymentsStatus() {
    return useQuery({ queryKey: paymentsKeys.status(), queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<PaymentsStatusDto>>("/integrations/pagamentos/status")).data) })
}

export function useBillingEvents() {
    return useQuery({ queryKey: paymentsKeys.events(), queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<BillingEventDto[]>>("/integrations/pagamentos/events")).data) })
}

/** Eventos do webhook e mudanças de registro chegam pelo canal privado da integração. */
export function usePaymentsRealtime() {
    const queryClient = useQueryClient()
    useEffect(() => {
        if (!isRealtimeAvailable()) return
        const name = integrationDebugChannel(PAGAMENTOS_INTEGRATION_ID)
        const channel = acquireChannel(name)
        const refreshEvents = () => void queryClient.invalidateQueries({ queryKey: paymentsKeys.events() })
        const refreshStatus = () => void queryClient.invalidateQueries({ queryKey: paymentsKeys.status() })
        channel.bind(BILLING_EVENT_RECORDED_EVENT, refreshEvents)
        channel.bind(PAYMENTS_STATUS_CHANGED_EVENT, refreshStatus)
        // Ao reconectar, refaz as consultas (nada se perde).
        channel.bind("pusher:subscription_succeeded", refreshEvents)
        return () => {
            channel.unbind(BILLING_EVENT_RECORDED_EVENT, refreshEvents)
            channel.unbind(PAYMENTS_STATUS_CHANGED_EVENT, refreshStatus)
            channel.unbind("pusher:subscription_succeeded", refreshEvents)
            releaseChannel(name)
        }
    }, [queryClient])
}

export function useRegisterWebhook() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().post<ApiResponse<{ webhookUrl: string; avisoRemocao: string | null }>>("/integrations/pagamentos/webhook-register")).data),
        onSuccess: (data) => {
            if (data.avisoRemocao) toast.warning(data.avisoRemocao)
            else toast.success("Webhook registrado")
            void queryClient.invalidateQueries({ queryKey: paymentsKeys.all })
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível registrar o webhook")),
    })
}

export function useReprocessEvent() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (id: string) => unwrapApi((await integrationsApi().post<ApiResponse<{ resultado: string; motivo: string | null }>>(`/integrations/pagamentos/events/${id}/reprocess`)).data),
        onSuccess: (data) => {
            if (data.resultado === "falha") toast.error(data.motivo ?? "O evento falhou de novo")
            else toast.success("Evento reprocessado")
            void queryClient.invalidateQueries({ queryKey: paymentsKeys.events() })
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível reprocessar o evento")),
    })
}

function Notice({ tone, children }: { tone: "warning" | "danger" | "info"; children: ReactNode }) {
    const Icon = tone === "info" ? Info : AlertTriangle
    return (
        <div role={tone === "info" ? "status" : "alert"} className={cn("flex gap-2 rounded-md border p-3 text-sm", tone === "warning" && "border-yellow-500/40 bg-yellow-500/10", tone === "danger" && "border-destructive/40 bg-destructive/10", tone === "info" && "border-primary/30 bg-primary/5")}>
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{children}</span>
        </div>
    )
}

/**
 * Webhook do gateway: situação no modo em uso, "Registrar webhook" (a integração gera o segredo e registra pela API) e
 * "Registrar de novo" com confirmação. Sem endereço https público, o registro fica bloqueado com o motivo.
 */
export function PaymentsWebhookBlock({ status, readOnly }: { status: PaymentsStatusDto; readOnly: boolean }) {
    const register = useRegisterWebhook()
    const [confirming, setConfirming] = useState(false)
    const registered = status.webhook.registrado
    const ready = Boolean(status.gateway && status.chaveConfigurada && status.chaveNoModoCerto)
    return (
        <div className="flex flex-col gap-3" data-testid="payments-webhook">
            <div className="flex flex-wrap items-center gap-2">
                <Badge variant={registered ? "success" : "warning"}>{registered ? "Webhook registrado" : "Webhook não registrado"}</Badge>
                <Badge variant="outline">{PAYMENTS_MODE_LABEL[status.modo]}</Badge>
                {status.disponivel && <Badge variant="success">Pagamento disponível</Badge>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="payments-webhook-url">Endereço do webhook</Label>
                <Input id="payments-webhook-url" className="font-mono text-xs" value={status.webhook.url ?? status.urlEsperada} readOnly />
            </div>
            {registered && status.webhook.registradoEm && <p className="text-sm text-muted-foreground">Registrado em {formatDayTime(status.webhook.registradoEm)}</p>}
            {!status.urlPublica && <Notice tone="warning">{PAYMENTS_WEBHOOK_NEEDS_HTTPS.message}</Notice>}
            {status.gateway && !status.chaveConfigurada && <Notice tone="warning">Informe a chave de API do {PAYMENTS_MODE_LABEL[status.modo]} e salve antes de registrar o webhook.</Notice>}
            {status.gateway && status.chaveConfigurada && !status.chaveNoModoCerto && (
                <Notice tone="danger">A chave informada é de outro ambiente: o {PAYMENTS_MODE_LABEL[status.modo]} usa {status.modo === "teste" ? "abc_dev_" : "abc_prod_"}.</Notice>
            )}
            {status.webhook.anteriorPendente && <Notice tone="info">O webhook anterior ainda não foi removido; ele continua aceito até o próximo registro.</Notice>}
            {status.recusas.total > 0 && status.recusas.ultimaEm && (
                <p className="text-sm text-muted-foreground">
                    Entregas recusadas pela verificação (aproximado): cerca de {status.recusas.total.toLocaleString("pt-BR")} · última em {formatDayTime(status.recusas.ultimaEm)}
                </p>
            )}
            {!readOnly && (
                <div>
                    <Button type="button" variant={registered ? "outline" : "default"} disabled={!ready || !status.urlPublica || register.isPending} onClick={() => (registered ? setConfirming(true) : register.mutate())}>
                        {register.isPending ? "Registrando…" : registered ? "Registrar de novo" : "Registrar webhook"}
                    </Button>
                </div>
            )}
            <AlertDialog open={confirming} onOpenChange={setConfirming}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Registrar o webhook de novo?</AlertDialogTitle>
                        <AlertDialogDescription>Um segredo novo é gerado e o webhook é criado de novo no gateway. O anterior é removido em seguida; durante a troca, os dois são aceitos.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => register.mutate()}>Registrar de novo</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

/** As permissões que a chave de API precisa ter: lista fixa, exibida para quem configura. */
export function PaymentsPermissionsHint({ permissions }: { permissions: readonly string[] }) {
    return (
        <div className="flex flex-col gap-2" data-testid="payments-permissions">
            <p className="text-sm text-muted-foreground">Crie a chave da API v2 com estas permissões. O Modo Teste e a Produção usam chaves, produtos, clientes e webhooks separados.</p>
            <ul className="flex flex-wrap gap-1.5" aria-label="Permissões da chave">
                {permissions.map((permission) => (
                    <li key={permission} className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs">
                        {permission}
                    </li>
                ))}
            </ul>
        </div>
    )
}

const RESULT: Record<BillingEventDto["resultado"], { label: string; variant: "success" | "secondary" | "destructive" | "outline" }> = {
    processando: { label: "Processando", variant: "outline" },
    processado: { label: "Processado", variant: "success" },
    ignorado: { label: "Ignorado", variant: "secondary" },
    falha: { label: "Falha", variant: "destructive" },
}

const item = { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.2 } }

/** Últimos 50 eventos do gateway: tipo, data, quem, resultado e motivo, com "Reprocessar" nos que falharam. */
export function PaymentsEventsList({ readOnly, noOwnerLabel = "Sem empresa" }: { readOnly: boolean; noOwnerLabel?: string }) {
    const query = useBillingEvents()
    const reprocess = useReprocessEvent()
    if (query.isLoading) return <Skeleton className="h-32 w-full" />
    if (query.isError || !query.data) return <ErrorState title="Não foi possível carregar os eventos" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
    if (query.data.length === 0) return <EmptyState icon={FileText} title="Nenhum evento recebido" description="Os eventos do gateway aparecem aqui assim que o webhook for chamado." />
    return (
        <ul className="flex flex-col gap-2" aria-label="Eventos do gateway" data-testid="payments-events">
            <AnimatePresence initial={false}>
                {query.data.map((event) => {
                    const result = RESULT[event.resultado]
                    return (
                        <motion.li key={event.id} {...item} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className="font-mono text-sm">{event.evento}</span>
                                <span className="text-sm text-muted-foreground">
                                    {formatDayTime(event.recebidoEm)} · {event.empresa?.nome ?? noOwnerLabel} · {event.modo === "producao" ? "Produção" : "Modo Teste"}
                                    {event.tentativas > 1 ? ` · ${event.tentativas} tentativas` : ""}
                                </span>
                                {event.motivo && <span className="text-sm text-muted-foreground">{event.motivo}</span>}
                            </div>
                            <Badge variant={result.variant}>{result.label}</Badge>
                            {!readOnly && event.resultado === "falha" && (
                                <Button type="button" variant="outline" size="sm" disabled={reprocess.isPending && reprocess.variables === event.id} onClick={() => reprocess.mutate(event.id)}>
                                    Reprocessar
                                </Button>
                            )}
                        </motion.li>
                    )
                })}
            </AnimatePresence>
        </ul>
    )
}

function Section({ title, description, delay, target, children }: { title: string; description: string; delay: number; target: Record<string, string | undefined>; children: ReactNode }) {
    return (
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay }} {...target}>
            <Card>
                <CardHeader>
                    <CardTitle>{title}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>{children}</CardContent>
            </Card>
        </motion.div>
    )
}

/** Webhook do gateway no modo em uso, as permissões da chave e os eventos recebidos. Gateway, modo e chaves ficam nos cards de campos. */
export function PaymentsSettingsCard({ readOnly = false, noOwnerLabel }: { readOnly?: boolean; noOwnerLabel?: string }) {
    const status = usePaymentsStatus()
    usePaymentsRealtime()
    const webhookTarget = useTargetProps("pagamentos.webhook")
    const eventsTarget = useTargetProps("pagamentos.eventos")
    return (
        <>
            <Section title="Webhook" description="Endereço que o gateway chama quando uma assinatura é contratada, renovada, trocada ou cancelada." delay={0.05} target={webhookTarget}>
                <AnimatePresence mode="wait" initial={false}>
                    {status.isLoading ? (
                        <motion.div key="loading">
                            <Skeleton className="h-32 w-full" />
                        </motion.div>
                    ) : status.isError || !status.data ? (
                        <motion.div key="error">
                            <ErrorState title="Não foi possível carregar o webhook" description={apiErrorMessage(status.error, "Tente novamente.")} onRetry={() => void status.refetch()} />
                        </motion.div>
                    ) : (
                        <motion.div key="ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4">
                            <PaymentsWebhookBlock status={status.data} readOnly={readOnly} />
                            <PaymentsPermissionsHint permissions={status.data.permissoes} />
                        </motion.div>
                    )}
                </AnimatePresence>
            </Section>
            <Section title="Eventos recebidos" description="Os últimos 50 eventos do gateway. Os que falharam podem ser reprocessados." delay={0.1} target={eventsTarget}>
                <PaymentsEventsList readOnly={readOnly} noOwnerLabel={noOwnerLabel} />
            </Section>
        </>
    )
}

/** Adaptador de cliente: os cards do webhook e dos eventos abaixo dos campos. */
export function pagamentosClient(options: { noOwnerLabel?: string } = {}): IntegrationClientAdapter {
    return defineIntegrationClient({ id: PAGAMENTOS_INTEGRATION_ID, cards: ({ readOnly }: IntegrationEditorFormProps) => <PaymentsSettingsCard readOnly={readOnly} noOwnerLabel={options.noOwnerLabel} /> })
}
