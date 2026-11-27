"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { aiAppName } from "../../../../config.js";
import Link from "next/link.js";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Gauge, KeyRound, TriangleAlert } from "lucide-react";
import { EmptyState } from "../../../../../../react/feedback/EmptyState.js";
import { ErrorState } from "../../../../../../react/feedback/ErrorState.js";
import { RefreshIconButton } from "../../../../../../react/metrics/RefreshIconButton.js";
import { StaleBadge } from "../../../../../../react/metrics/StaleBadge.js";
import { PanelMessage } from "../../../../../../react/metrics/PanelMessage.js";
import { Button } from "../../../../../../react/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../../../react/ui/card.js";
import { useNow } from "../../../../../../react/hooks/useNow.js";
import { apiErrorMessage } from "../../../../../../react/runtime.js";
import { useIntegrationsRegistry } from "../../../../../../react/provider.js";
import { GO_STALE_AFTER_MS } from "../../go-constants.js";
import { goKeyLabel, isGoUsageStale } from "../../go-logic.js";
import { useOpencodeGoUsage, useOpencodeGoUsageRealtime, useRefreshOpencodeGoUsage } from "../../hooks/useOpencodeGoUsage.js";
import { CycleUsageChart } from "../../../subscription-usage/components/CycleUsageChart.js";
import { SubscriptionUsageSkeleton } from "../../../subscription-usage/components/SubscriptionUsageSkeleton.js";
import { UsageWindows } from "../../../subscription-usage/components/UsageWindows.js";
import { GoCoverageNotes } from "./GoCoverageNotes.js";
import { GoUsageHeader } from "./GoUsageHeader.js";
/**
 * Consumo da assinatura OpenCode Go (OPE-167), lido do Console com a chave do filtro: % do mês, renovação,
 * as três janelas e o gráfico com a previsão. Só percentual (o medidor não é dinheiro); o único valor em
 * US$ é o gasto real do ciclo, discreto. Atualiza pelo evento da rotina; o botão relê na hora.
 */
export function OpencodeGoSubscriptionCard({ query }) {
    const registry = useIntegrationsRegistry();
    const reduceMotion = useReducedMotion();
    const usage = useOpencodeGoUsage(query);
    useOpencodeGoUsageRealtime();
    const refresh = useRefreshOpencodeGoUsage(query);
    const now = useNow(30_000);
    const data = usage.data;
    const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "request-error" : (data?.state ?? "loading");
    const stale = data?.state === "ok" && isGoUsageStale(data.checkedAt, now, GO_STALE_AFTER_MS);
    const retry = () => refresh.mutate();
    const keyLabel = data ? goKeyLabel(data.scope, data.keyName) : null;
    const failedKeys = data?.state === "ok" ? (data.scope?.failed ?? []) : [];
    return (_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [_jsx(Gauge, { className: "h-4 w-4 text-primary", "aria-hidden": true }), "Assinatura OpenCode Go"] }), _jsxs("div", { className: "flex items-center gap-1.5", children: [stale && _jsx(StaleBadge, { title: "A assinatura n\u00E3o \u00E9 lida h\u00E1 mais de 15 min. Confira a rotina \u201Copencode-go-usage-refresh\u201D em Integra\u00E7\u00F5es \u203A Crons." }), _jsx(RefreshIconButton, { onClick: retry, busy: refresh.isPending || usage.isFetching, disabled: query === null || refresh.isPending, ariaLabel: "Atualizar consumo da assinatura OpenCode Go" })] })] }), _jsxs("p", { className: "text-sm text-muted-foreground", children: ["Uso da assinatura inteira, lido do Console do OpenCode Go: inclui outros clientes (OpenCode no host ou no desktop), n\u00E3o s\u00F3 o ", aiAppName(), ".", keyLabel && (_jsxs(_Fragment, { children: [" ", _jsxs("span", { "data-go-keys": true, title: data?.scope?.keys.map((key) => key.name).join(", "), children: [keyLabel, "."] })] }))] })] }), _jsx(CardContent, { children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reduceMotion ? 0 : 0.15 }, children: [view === "invalid" && _jsx(ErrorState, { title: "Per\u00EDodo inv\u00E1lido", description: "Selecione datas v\u00E1lidas, com in\u00EDcio anterior ao fim." }), view === "loading" && _jsx(SubscriptionUsageSkeleton, {}), view === "request-error" && _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a assinatura", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }), view === "error" && _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel ler a assinatura", description: data?.message ?? "Tente novamente.", onRetry: retry }), view === "unconfigured" && (_jsx(PanelMessage, { icon: KeyRound, title: "Nenhuma chave do OpenCode Go em uso", description: data?.message ?? undefined, children: _jsx(Button, { asChild: true, size: "sm", variant: "outline", className: "h-6 px-2 text-[11px]", children: _jsx(Link, { href: registry.path("ai_opencode_go"), children: "Cadastrar chave" }) }) })), view === "no-key" && _jsx(EmptyState, { icon: KeyRound, title: "Sem assinatura para este filtro", description: data?.message ?? undefined }), view === "ok" && data && (_jsxs("div", { className: "space-y-5", children: [_jsx(AnimatePresence, { initial: false, children: failedKeys.length > 0 && (_jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: reduceMotion ? 0 : 0.2 }, children: _jsx(PanelMessage, { icon: TriangleAlert, tone: "warning", title: "Cobertura parcial", description: `Fora da soma: ${failedKeys.map((key) => `${key.name} (${key.message})`).join("; ")}` }) }, "partial")) }), _jsx(GoUsageHeader, { data: data }), _jsx(UsageWindows, { meters: data.meters, now: now, subject: "OpenCode Go" }), data.chart ? (_jsxs("div", { className: "space-y-2", children: [_jsx(CycleUsageChart, { chart: data.chart, dailyAverage: data.forecast?.dailyAverage ?? null, subject: "OpenCode Go" }), _jsx(GoCoverageNotes, { chart: data.chart, scope: data.scope })] })) : (data.chartMessage && _jsx(PanelMessage, { icon: TriangleAlert, tone: "warning", title: "Gr\u00E1fico indispon\u00EDvel", description: data.chartMessage }))] }))] }, view) }) })] }));
}
