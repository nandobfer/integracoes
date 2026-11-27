"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { aiAppName } from "../../../config.js";
import Link from "next/link.js";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CircleOff, Gauge, KeyRound, TriangleAlert } from "lucide-react";
import { EmptyState } from "../../../../../react/feedback/EmptyState.js";
import { ErrorState } from "../../../../../react/feedback/ErrorState.js";
import { PanelMessage } from "../../../../../react/metrics/PanelMessage.js";
import { RefreshIconButton } from "../../../../../react/metrics/RefreshIconButton.js";
import { StaleBadge } from "../../../../../react/metrics/StaleBadge.js";
import { Button } from "../../../../../react/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../../react/ui/card.js";
import { useNow } from "../../../../../react/hooks/useNow.js";
import { apiErrorMessage } from "../../../../../react/runtime.js";
import { useIntegrationsRegistry } from "../../../../../react/provider.js";
import { CycleUsageChart } from "../../subscription-usage/components/CycleUsageChart.js";
import { SubscriptionUsageHeader } from "../../subscription-usage/components/SubscriptionUsageHeader.js";
import { SubscriptionUsageSkeleton } from "../../subscription-usage/components/SubscriptionUsageSkeleton.js";
import { UsageWindows } from "../../subscription-usage/components/UsageWindows.js";
import { formatUsageDateTime, formatUsageUsd, isUsageStale } from "../../subscription-usage/cycle-logic.js";
import { CC_STALE_AFTER_MS } from "../constants.js";
import { useCommandCodeUsage, useCommandCodeUsageRealtime, useRefreshCommandCodeUsage } from "../hooks/useCommandCodeUsage.js";
import { ccKeyLabel } from "../logic.js";
import { CcCoverageNotes } from "./CcCoverageNotes.js";
const SUBJECT = "Command Code";
/** Valores em US$ discretos à direita do cabeçalho: valor de uso do ciclo (preço de API) e créditos extras. */
function CcMoneyAside({ data }) {
    if (data.usageValueUsd === null && data.extraCreditsUsd === null)
        return null;
    return (_jsxs("div", { className: "space-y-0.5 pt-1 text-right text-[11px] text-muted-foreground", children: [data.usageValueUsd !== null && (_jsxs("p", { title: "Soma do custo das requisi\u00E7\u00F5es a pre\u00E7o de API desde o in\u00EDcio do ciclo (usage/summary). N\u00E3o \u00E9 o valor cobrado pela assinatura.", "data-cc-usage-value": true, children: ["Valor de uso no ciclo: ", formatUsageUsd(data.usageValueUsd), data.usageValuePartial && _jsx("span", { children: " (parcial: alguma conta n\u00E3o informou)" })] })), data.extraCreditsUsd !== null && _jsxs("p", { "data-cc-extra": true, children: ["Cr\u00E9ditos extras: ", formatUsageUsd(data.extraCreditsUsd)] })] }));
}
/**
 * Consumo da assinatura Command Code (OPE-190), lido da API da CLI com a chave do filtro: % do mês, renovação, as
 * janelas de 5h e semanal, o mensal derivado e o gráfico com a previsão. O dinheiro aparece só discreto. Atualiza
 * pelo evento da rotina; o botão relê na hora.
 */
export function CommandCodeSubscriptionCard({ query }) {
    const registry = useIntegrationsRegistry();
    const reduceMotion = useReducedMotion();
    const usage = useCommandCodeUsage(query);
    useCommandCodeUsageRealtime();
    const refresh = useRefreshCommandCodeUsage(query);
    const now = useNow(30_000);
    const data = usage.data;
    const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "request-error" : (data?.state ?? "loading");
    const stale = data?.state === "ok" && isUsageStale(data.checkedAt, now, CC_STALE_AFTER_MS);
    const retry = () => refresh.mutate();
    const keyLabel = data ? ccKeyLabel(data.scope, data.keyName) : null;
    const failedKeys = data?.state === "ok" ? (data.scope?.failed ?? []) : [];
    const renewalTitle = data?.cycle ? `Renova em ${formatUsageDateTime(data.cycle.endsAt)}${data.scope?.cyclesDiffer && data.scope.cycleKeyName ? ` — renovação mais próxima entre as contas somadas (chave ${data.scope.cycleKeyName})` : ""}` : undefined;
    return (_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [_jsx(Gauge, { className: "h-4 w-4 text-primary", "aria-hidden": true }), "Assinatura Command Code"] }), _jsxs("div", { className: "flex items-center gap-1.5", children: [stale && _jsx(StaleBadge, { title: "A assinatura n\u00E3o \u00E9 lida h\u00E1 mais de 15 min. Confira a rotina \u201Ccommand-code-usage-refresh\u201D em Integra\u00E7\u00F5es \u203A Crons." }), _jsx(RefreshIconButton, { onClick: retry, busy: refresh.isPending || usage.isFetching, disabled: query === null || refresh.isPending, ariaLabel: "Atualizar consumo da assinatura Command Code" })] })] }), _jsxs("p", { className: "text-sm text-muted-foreground", children: ["Uso da conta inteira (CLI, outros clientes e o ", aiAppName(), "), lido da API da CLI do Command Code.", data?.planId && _jsxs("span", { "data-cc-plan": true, children: [" Plano: ", data.planId, "."] }), keyLabel && (_jsxs("span", { "data-cc-keys": true, title: data?.scope?.keys.map((key) => key.name).join(", "), children: [" ", keyLabel, "."] }))] })] }), _jsx(CardContent, { children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reduceMotion ? 0 : 0.15 }, children: [view === "invalid" && _jsx(ErrorState, { title: "Per\u00EDodo inv\u00E1lido", description: "Selecione datas v\u00E1lidas, com in\u00EDcio anterior ao fim." }), view === "loading" && _jsx(SubscriptionUsageSkeleton, {}), view === "request-error" && _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a assinatura", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }), view === "error" && _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel ler a assinatura", description: data?.message ?? "Tente novamente.", onRetry: retry }), view === "unavailable" && _jsx(PanelMessage, { icon: CircleOff, tone: "warning", title: "Assinatura n\u00E3o leg\u00EDvel", description: data?.message ?? undefined }), view === "unconfigured" && (_jsx(PanelMessage, { icon: KeyRound, title: "Nenhuma chave do Command Code em uso", description: data?.message ?? undefined, children: _jsx(Button, { asChild: true, size: "sm", variant: "outline", className: "h-6 px-2 text-[11px]", children: _jsx(Link, { href: registry.path("ai_command_code"), children: "Cadastrar chave" }) }) })), view === "no-key" && _jsx(EmptyState, { icon: KeyRound, title: "Sem assinatura para este filtro", description: data?.message ?? undefined }), view === "ok" && data && (_jsxs("div", { className: "space-y-5", children: [_jsx(AnimatePresence, { initial: false, children: failedKeys.length > 0 && (_jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: reduceMotion ? 0 : 0.2 }, children: _jsx(PanelMessage, { icon: TriangleAlert, tone: "warning", title: "Cobertura parcial", description: `Fora da soma: ${failedKeys.map((key) => `${key.name} (${key.message})`).join("; ")}` }) }, "partial")) }), _jsx(SubscriptionUsageHeader, { view: data, label: "Uso do Command Code", renewalTitle: renewalTitle, aside: _jsx(CcMoneyAside, { data: data }) }), data.meters.length > 0 && _jsx(UsageWindows, { meters: data.meters, now: now, subject: SUBJECT }), data.chart ? (_jsxs("div", { className: "space-y-2", children: [_jsx(CycleUsageChart, { chart: data.chart, dailyAverage: data.forecast?.dailyAverage ?? null, subject: SUBJECT }), _jsx(CcCoverageNotes, { chart: data.chart, scope: data.scope })] })) : (data.chartMessage && _jsx(PanelMessage, { icon: TriangleAlert, tone: data.noWindows ? "muted" : "warning", title: data.noWindows ? "Sem janelas de uso" : "Gráfico indisponível", description: data.chartMessage }))] }))] }, view) }) })] }));
}
