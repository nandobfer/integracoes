"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, FileText, Info } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { integrationDebugChannel } from "../../core/definition.js";
import { defineIntegrationClient } from "../../react/adapter.js";
import { cardMotion } from "../../react/central/detail/draft.js";
import { EmptyState } from "../../react/feedback/EmptyState.js";
import { ErrorState } from "../../react/feedback/ErrorState.js";
import { cn } from "../../react/lib/utils.js";
import { useTargetProps } from "../../react/provider.js";
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog.js";
import { Badge } from "../../react/ui/badge.js";
import { Button } from "../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card.js";
import { Input } from "../../react/ui/input.js";
import { Label } from "../../react/ui/label.js";
import { Skeleton } from "../../react/ui/skeleton.js";
import { BILLING_EVENT_RECORDED_EVENT, PAGAMENTOS_INTEGRATION_ID, PAYMENTS_MODE_LABEL, PAYMENTS_STATUS_CHANGED_EVENT, PAYMENTS_WEBHOOK_NEEDS_HTTPS } from "./index.js";
/** Chaves das consultas (o app pode invalidar as mesmas, ex.: o bloco de produtos dos planos). */
export const paymentsKeys = {
    all: ["payments-admin"],
    status: () => [...paymentsKeys.all, "status"],
    events: () => [...paymentsKeys.all, "events"],
};
const BR_OFFSET_MS = 3 * 60 * 60 * 1000;
/** "dd/mm às HH:mm" no relógio de Brasília. */
export function formatDayTime(iso) {
    const wall = new Date(new Date(iso).getTime() - BR_OFFSET_MS);
    return format(new Date(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate(), wall.getUTCHours(), wall.getUTCMinutes()), "dd/MM 'às' HH:mm", { locale: ptBR });
}
export function usePaymentsStatus() {
    return useQuery({ queryKey: paymentsKeys.status(), queryFn: async () => unwrapApi((await integrationsApi().get("/integrations/pagamentos/status")).data) });
}
export function useBillingEvents() {
    return useQuery({ queryKey: paymentsKeys.events(), queryFn: async () => unwrapApi((await integrationsApi().get("/integrations/pagamentos/events")).data) });
}
/** Eventos do webhook e mudanças de registro chegam pelo canal privado da integração. */
export function usePaymentsRealtime() {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!isRealtimeAvailable())
            return;
        const name = integrationDebugChannel(PAGAMENTOS_INTEGRATION_ID);
        const channel = acquireChannel(name);
        const refreshEvents = () => void queryClient.invalidateQueries({ queryKey: paymentsKeys.events() });
        const refreshStatus = () => void queryClient.invalidateQueries({ queryKey: paymentsKeys.status() });
        channel.bind(BILLING_EVENT_RECORDED_EVENT, refreshEvents);
        channel.bind(PAYMENTS_STATUS_CHANGED_EVENT, refreshStatus);
        // Ao reconectar, refaz as consultas (nada se perde).
        channel.bind("pusher:subscription_succeeded", refreshEvents);
        return () => {
            channel.unbind(BILLING_EVENT_RECORDED_EVENT, refreshEvents);
            channel.unbind(PAYMENTS_STATUS_CHANGED_EVENT, refreshStatus);
            channel.unbind("pusher:subscription_succeeded", refreshEvents);
            releaseChannel(name);
        };
    }, [queryClient]);
}
export function useRegisterWebhook() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().post("/integrations/pagamentos/webhook-register")).data),
        onSuccess: (data) => {
            if (data.avisoRemocao)
                toast.warning(data.avisoRemocao);
            else
                toast.success("Webhook registrado");
            void queryClient.invalidateQueries({ queryKey: paymentsKeys.all });
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível registrar o webhook")),
    });
}
export function useReprocessEvent() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id) => unwrapApi((await integrationsApi().post(`/integrations/pagamentos/events/${id}/reprocess`)).data),
        onSuccess: (data) => {
            if (data.resultado === "falha")
                toast.error(data.motivo ?? "O evento falhou de novo");
            else
                toast.success("Evento reprocessado");
            void queryClient.invalidateQueries({ queryKey: paymentsKeys.events() });
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Não foi possível reprocessar o evento")),
    });
}
function Notice({ tone, children }) {
    const Icon = tone === "info" ? Info : AlertTriangle;
    return (_jsxs("div", { role: tone === "info" ? "status" : "alert", className: cn("flex gap-2 rounded-md border p-3 text-sm", tone === "warning" && "border-yellow-500/40 bg-yellow-500/10", tone === "danger" && "border-destructive/40 bg-destructive/10", tone === "info" && "border-primary/30 bg-primary/5"), children: [_jsx(Icon, { className: "mt-0.5 h-4 w-4 shrink-0", "aria-hidden": true }), _jsx("span", { children: children })] }));
}
/**
 * Webhook do gateway: situação no modo em uso, "Registrar webhook" (a integração gera o segredo e registra pela API) e
 * "Registrar de novo" com confirmação. Sem endereço https público, o registro fica bloqueado com o motivo.
 */
export function PaymentsWebhookBlock({ status, readOnly }) {
    const register = useRegisterWebhook();
    const [confirming, setConfirming] = useState(false);
    const registered = status.webhook.registrado;
    const ready = Boolean(status.gateway && status.chaveConfigurada && status.chaveNoModoCerto);
    return (_jsxs("div", { className: "flex flex-col gap-3", "data-testid": "payments-webhook", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsx(Badge, { variant: registered ? "success" : "warning", children: registered ? "Webhook registrado" : "Webhook não registrado" }), _jsx(Badge, { variant: "outline", children: PAYMENTS_MODE_LABEL[status.modo] }), status.disponivel && _jsx(Badge, { variant: "success", children: "Pagamento dispon\u00EDvel" })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "payments-webhook-url", children: "Endere\u00E7o do webhook" }), _jsx(Input, { id: "payments-webhook-url", className: "font-mono text-xs", value: status.webhook.url ?? status.urlEsperada, readOnly: true })] }), registered && status.webhook.registradoEm && _jsxs("p", { className: "text-sm text-muted-foreground", children: ["Registrado em ", formatDayTime(status.webhook.registradoEm)] }), !status.urlPublica && _jsx(Notice, { tone: "warning", children: PAYMENTS_WEBHOOK_NEEDS_HTTPS.message }), status.gateway && !status.chaveConfigurada && _jsxs(Notice, { tone: "warning", children: ["Informe a chave de API do ", PAYMENTS_MODE_LABEL[status.modo], " e salve antes de registrar o webhook."] }), status.gateway && status.chaveConfigurada && !status.chaveNoModoCerto && (_jsxs(Notice, { tone: "danger", children: ["A chave informada \u00E9 de outro ambiente: o ", PAYMENTS_MODE_LABEL[status.modo], " usa ", status.modo === "teste" ? "abc_dev_" : "abc_prod_", "."] })), status.webhook.anteriorPendente && _jsx(Notice, { tone: "info", children: "O webhook anterior ainda n\u00E3o foi removido; ele continua aceito at\u00E9 o pr\u00F3ximo registro." }), status.recusas.total > 0 && status.recusas.ultimaEm && (_jsxs("p", { className: "text-sm text-muted-foreground", children: ["Entregas recusadas pela verifica\u00E7\u00E3o (aproximado): cerca de ", status.recusas.total.toLocaleString("pt-BR"), " \u00B7 \u00FAltima em ", formatDayTime(status.recusas.ultimaEm)] })), !readOnly && (_jsx("div", { children: _jsx(Button, { type: "button", variant: registered ? "outline" : "default", disabled: !ready || !status.urlPublica || register.isPending, onClick: () => (registered ? setConfirming(true) : register.mutate()), children: register.isPending ? "Registrando…" : registered ? "Registrar de novo" : "Registrar webhook" }) })), _jsx(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Registrar o webhook de novo?" }), _jsx(AlertDialogDescription, { children: "Um segredo novo \u00E9 gerado e o webhook \u00E9 criado de novo no gateway. O anterior \u00E9 removido em seguida; durante a troca, os dois s\u00E3o aceitos." })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { onClick: () => register.mutate(), children: "Registrar de novo" })] })] }) })] }));
}
/** As permissões que a chave de API precisa ter: lista fixa, exibida para quem configura. */
export function PaymentsPermissionsHint({ permissions }) {
    return (_jsxs("div", { className: "flex flex-col gap-2", "data-testid": "payments-permissions", children: [_jsx("p", { className: "text-sm text-muted-foreground", children: "Crie a chave da API v2 com estas permiss\u00F5es. O Modo Teste e a Produ\u00E7\u00E3o usam chaves, produtos, clientes e webhooks separados." }), _jsx("ul", { className: "flex flex-wrap gap-1.5", "aria-label": "Permiss\u00F5es da chave", children: permissions.map((permission) => (_jsx("li", { className: "rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs", children: permission }, permission))) })] }));
}
const RESULT = {
    processando: { label: "Processando", variant: "outline" },
    processado: { label: "Processado", variant: "success" },
    ignorado: { label: "Ignorado", variant: "secondary" },
    falha: { label: "Falha", variant: "destructive" },
};
const item = { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.2 } };
/** Últimos 50 eventos do gateway: tipo, data, quem, resultado e motivo, com "Reprocessar" nos que falharam. */
export function PaymentsEventsList({ readOnly, noOwnerLabel = "Sem empresa" }) {
    const query = useBillingEvents();
    const reprocess = useReprocessEvent();
    if (query.isLoading)
        return _jsx(Skeleton, { className: "h-32 w-full" });
    if (query.isError || !query.data)
        return _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar os eventos", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() });
    if (query.data.length === 0)
        return _jsx(EmptyState, { icon: FileText, title: "Nenhum evento recebido", description: "Os eventos do gateway aparecem aqui assim que o webhook for chamado." });
    return (_jsx("ul", { className: "flex flex-col gap-2", "aria-label": "Eventos do gateway", "data-testid": "payments-events", children: _jsx(AnimatePresence, { initial: false, children: query.data.map((event) => {
                const result = RESULT[event.resultado];
                return (_jsxs(motion.li, { ...item, className: "flex flex-wrap items-center gap-3 rounded-md border p-3", children: [_jsxs("div", { className: "flex min-w-0 flex-1 flex-col gap-0.5", children: [_jsx("span", { className: "font-mono text-sm", children: event.evento }), _jsxs("span", { className: "text-sm text-muted-foreground", children: [formatDayTime(event.recebidoEm), " \u00B7 ", event.empresa?.nome ?? noOwnerLabel, " \u00B7 ", event.modo === "producao" ? "Produção" : "Modo Teste", event.tentativas > 1 ? ` · ${event.tentativas} tentativas` : ""] }), event.motivo && _jsx("span", { className: "text-sm text-muted-foreground", children: event.motivo })] }), _jsx(Badge, { variant: result.variant, children: result.label }), !readOnly && event.resultado === "falha" && (_jsx(Button, { type: "button", variant: "outline", size: "sm", disabled: reprocess.isPending && reprocess.variables === event.id, onClick: () => reprocess.mutate(event.id), children: "Reprocessar" }))] }, event.id));
            }) }) }));
}
function Section({ title, description, delay, target, children }) {
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay }, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: title }), _jsx(CardDescription, { children: description })] }), _jsx(CardContent, { children: children })] }) }));
}
/** Webhook do gateway no modo em uso, as permissões da chave e os eventos recebidos. Gateway, modo e chaves ficam nos cards de campos. */
export function PaymentsSettingsCard({ readOnly = false, noOwnerLabel }) {
    const status = usePaymentsStatus();
    usePaymentsRealtime();
    const webhookTarget = useTargetProps("pagamentos.webhook");
    const eventsTarget = useTargetProps("pagamentos.eventos");
    return (_jsxs(_Fragment, { children: [_jsx(Section, { title: "Webhook", description: "Endere\u00E7o que o gateway chama quando uma assinatura \u00E9 contratada, renovada, trocada ou cancelada.", delay: 0.05, target: webhookTarget, children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: status.isLoading ? (_jsx(motion.div, { children: _jsx(Skeleton, { className: "h-32 w-full" }) }, "loading")) : status.isError || !status.data ? (_jsx(motion.div, { children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar o webhook", description: apiErrorMessage(status.error, "Tente novamente."), onRetry: () => void status.refetch() }) }, "error")) : (_jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.18 }, className: "flex flex-col gap-4", children: [_jsx(PaymentsWebhookBlock, { status: status.data, readOnly: readOnly }), _jsx(PaymentsPermissionsHint, { permissions: status.data.permissoes })] }, "ok")) }) }), _jsx(Section, { title: "Eventos recebidos", description: "Os \u00FAltimos 50 eventos do gateway. Os que falharam podem ser reprocessados.", delay: 0.1, target: eventsTarget, children: _jsx(PaymentsEventsList, { readOnly: readOnly, noOwnerLabel: noOwnerLabel }) })] }));
}
/** Adaptador de cliente: os cards do webhook e dos eventos abaixo dos campos. */
export function pagamentosClient(options = {}) {
    return defineIntegrationClient({ id: PAGAMENTOS_INTEGRATION_ID, cards: ({ readOnly }) => _jsx(PaymentsSettingsCard, { readOnly: readOnly, noOwnerLabel: options.noOwnerLabel }) });
}
