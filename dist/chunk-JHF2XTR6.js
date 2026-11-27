"use client";
import {
  GoCoverageNotes
} from "./chunk-NQQABBFM.js";
import {
  GoUsageHeader
} from "./chunk-N3EMKHJQ.js";
import {
  useOpencodeGoUsage,
  useOpencodeGoUsageRealtime,
  useRefreshOpencodeGoUsage
} from "./chunk-BSUUZVHW.js";
import {
  PanelMessage
} from "./chunk-AD4U3FXC.js";
import {
  RefreshIconButton
} from "./chunk-QHLJ6P7S.js";
import {
  StaleBadge
} from "./chunk-QESDQH2M.js";
import {
  useNow
} from "./chunk-CSZ35I6G.js";
import {
  CycleUsageChart
} from "./chunk-S4SZ4EAK.js";
import {
  SubscriptionUsageSkeleton
} from "./chunk-4LWRKSQW.js";
import {
  UsageWindows
} from "./chunk-6PER3JYB.js";
import {
  EmptyState
} from "./chunk-5LYPY55K.js";
import {
  ErrorState
} from "./chunk-3POOQQJY.js";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";
import {
  useIntegrationsRegistry
} from "./chunk-BKTMTSRT.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  apiErrorMessage
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/opencode-quota/components/go/OpencodeGoSubscriptionCard.tsx
import { aiAppName } from "@nandobfer/integracoes/modules/integrations/ia/config";
import Link from "next/link.js";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Gauge, KeyRound, TriangleAlert } from "lucide-react";
import { GO_STALE_AFTER_MS } from "@nandobfer/integracoes/modules/integrations/ia/features/opencode-quota/go-constants";
import { goKeyLabel, isGoUsageStale } from "@nandobfer/integracoes/modules/integrations/ia/features/opencode-quota/go-logic";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function OpencodeGoSubscriptionCard({ query }) {
  const registry = useIntegrationsRegistry();
  const reduceMotion = useReducedMotion();
  const usage = useOpencodeGoUsage(query);
  useOpencodeGoUsageRealtime();
  const refresh = useRefreshOpencodeGoUsage(query);
  const now = useNow(3e4);
  const data = usage.data;
  const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "request-error" : data?.state ?? "loading";
  const stale = data?.state === "ok" && isGoUsageStale(data.checkedAt, now, GO_STALE_AFTER_MS);
  const retry = () => refresh.mutate();
  const keyLabel = data ? goKeyLabel(data.scope, data.keyName) : null;
  const failedKeys = data?.state === "ok" ? data.scope?.failed ?? [] : [];
  return /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx(Gauge, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          "Assinatura OpenCode Go"
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
          stale && /* @__PURE__ */ jsx(StaleBadge, { title: "A assinatura n\xE3o \xE9 lida h\xE1 mais de 15 min. Confira a rotina \u201Copencode-go-usage-refresh\u201D em Integra\xE7\xF5es \u203A Crons." }),
          /* @__PURE__ */ jsx(RefreshIconButton, { onClick: retry, busy: refresh.isPending || usage.isFetching, disabled: query === null || refresh.isPending, ariaLabel: "Atualizar consumo da assinatura OpenCode Go" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("p", { className: "text-sm text-muted-foreground", children: [
        "Uso da assinatura inteira, lido do Console do OpenCode Go: inclui outros clientes (OpenCode no host ou no desktop), n\xE3o s\xF3 o ",
        aiAppName(),
        ".",
        keyLabel && /* @__PURE__ */ jsxs(Fragment, { children: [
          " ",
          /* @__PURE__ */ jsxs("span", { "data-go-keys": true, title: data?.scope?.keys.map((key) => key.name).join(", "), children: [
            keyLabel,
            "."
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx(CardContent, { children: /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: /* @__PURE__ */ jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reduceMotion ? 0 : 0.15 }, children: [
      view === "invalid" && /* @__PURE__ */ jsx(ErrorState, { title: "Per\xEDodo inv\xE1lido", description: "Selecione datas v\xE1lidas, com in\xEDcio anterior ao fim." }),
      view === "loading" && /* @__PURE__ */ jsx(SubscriptionUsageSkeleton, {}),
      view === "request-error" && /* @__PURE__ */ jsx(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar a assinatura", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }),
      view === "error" && /* @__PURE__ */ jsx(ErrorState, { title: "N\xE3o foi poss\xEDvel ler a assinatura", description: data?.message ?? "Tente novamente.", onRetry: retry }),
      view === "unconfigured" && /* @__PURE__ */ jsx(PanelMessage, { icon: KeyRound, title: "Nenhuma chave do OpenCode Go em uso", description: data?.message ?? void 0, children: /* @__PURE__ */ jsx(Button, { asChild: true, size: "sm", variant: "outline", className: "h-6 px-2 text-[11px]", children: /* @__PURE__ */ jsx(Link, { href: registry.path("ai_opencode_go"), children: "Cadastrar chave" }) }) }),
      view === "no-key" && /* @__PURE__ */ jsx(EmptyState, { icon: KeyRound, title: "Sem assinatura para este filtro", description: data?.message ?? void 0 }),
      view === "ok" && data && /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
        /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: failedKeys.length > 0 && /* @__PURE__ */ jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: reduceMotion ? 0 : 0.2 }, children: /* @__PURE__ */ jsx(
          PanelMessage,
          {
            icon: TriangleAlert,
            tone: "warning",
            title: "Cobertura parcial",
            description: `Fora da soma: ${failedKeys.map((key) => `${key.name} (${key.message})`).join("; ")}`
          }
        ) }, "partial") }),
        /* @__PURE__ */ jsx(GoUsageHeader, { data }),
        /* @__PURE__ */ jsx(UsageWindows, { meters: data.meters, now, subject: "OpenCode Go" }),
        data.chart ? /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx(CycleUsageChart, { chart: data.chart, dailyAverage: data.forecast?.dailyAverage ?? null, subject: "OpenCode Go" }),
          /* @__PURE__ */ jsx(GoCoverageNotes, { chart: data.chart, scope: data.scope })
        ] }) : data.chartMessage && /* @__PURE__ */ jsx(PanelMessage, { icon: TriangleAlert, tone: "warning", title: "Gr\xE1fico indispon\xEDvel", description: data.chartMessage })
      ] })
    ] }, view) }) })
  ] });
}

export {
  OpencodeGoSubscriptionCard
};
