"use client";
import {
  useJevUsage
} from "./chunk-H2Y2WXUD.js";
import {
  useUsageKeyFilter
} from "./chunk-7GWTX64R.js";
import {
  useUsageRange
} from "./chunk-N4XC6XTA.js";
import {
  UsageBreakdownTable
} from "./chunk-JSHPHYRE.js";
import {
  AnimatedNumber
} from "./chunk-OPPHEFB5.js";
import {
  PresetDateRangeFilter
} from "./chunk-XJBWIK3P.js";
import {
  USAGE_FILTERS_GRID,
  UsageKeySelect
} from "./chunk-KIEXSY4O.js";
import {
  FilterGroup
} from "./chunk-D3HSHIDW.js";
import {
  UsageRefreshButton
} from "./chunk-6VXTBLT3.js";
import {
  EmptyState
} from "./chunk-5LYPY55K.js";
import {
  ErrorState
} from "./chunk-3POOQQJY.js";
import {
  Skeleton
} from "./chunk-MUSBIDLS.js";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";
import {
  apiErrorMessage
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/components/JevUsageCard.tsx
import { useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { formatJevCost, jevUsageRangeQuery } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/jev-usage";
import { withUsageKey } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/provider-usage";
import { jsx, jsxs } from "react/jsx-runtime";
function Metric({ label, value, cost = false }) {
  return /* @__PURE__ */ jsxs("div", { className: "rounded-lg border bg-muted/30 p-4", children: [
    /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: label }),
    /* @__PURE__ */ jsx("p", { className: "mt-2 break-words text-lg font-semibold tabular-nums", children: value === null ? /* @__PURE__ */ jsx("span", { title: "M\xE9trica n\xE3o informada", children: "N\xE3o informado" }) : /* @__PURE__ */ jsx(AnimatedNumber, { value, formatter: cost ? formatJevCost : void 0, duration: 0.2 }) })
  ] });
}
function JevUsageCard() {
  const reducedMotion = useReducedMotion();
  const { range, setRange, defaults } = useUsageRange();
  const usageKey = useUsageKeyFilter("jev");
  const query = useMemo(() => withUsageKey(jevUsageRangeQuery(range.usageFrom, range.usageTo), usageKey.value), [range.usageFrom, range.usageTo, usageKey.value]);
  const usage = useJevUsage(query);
  const data = usage.data;
  const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "error" : !data?.requests ? "empty" : "data";
  return /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx(BarChart3, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          "Consumo do JEV"
        ] }),
        /* @__PURE__ */ jsx(UsageRefreshButton, { fetching: usage.isFetching, disabled: query === null, onClick: () => void usage.refetch() })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: "Logs retidos por 90 dias. Entrada: US$ 0,042 por milh\xE3o de tokens; sa\xEDda gratuita." })
    ] }),
    /* @__PURE__ */ jsxs(CardContent, { className: "space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: USAGE_FILTERS_GRID, children: [
        /* @__PURE__ */ jsx(FilterGroup, { label: "Per\xEDodo", children: /* @__PURE__ */ jsx(PresetDateRangeFilter, { startDate: range.usageFrom, endDate: range.usageTo, onChange: (next) => setRange({ usageFrom: next.startDate, usageTo: next.endDate }) }) }),
        /* @__PURE__ */ jsx(UsageKeySelect, { value: usageKey.value, options: usageKey.options, onChange: usageKey.setValue })
      ] }),
      /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: /* @__PURE__ */ jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reducedMotion ? 0 : 0.15 }, children: [
        view === "invalid" && /* @__PURE__ */ jsx(ErrorState, { title: "Per\xEDodo inv\xE1lido", description: "Selecione datas v\xE1lidas, com in\xEDcio anterior ao fim.", onRetry: () => setRange(defaults) }),
        view === "loading" && /* @__PURE__ */ jsxs("div", { className: "space-y-4", role: "status", "aria-label": "Carregando consumo", children: [
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [
            /* @__PURE__ */ jsx(Skeleton, { className: "h-24" }),
            /* @__PURE__ */ jsx(Skeleton, { className: "h-24" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Skeleton, { className: "h-8 w-full" }),
            /* @__PURE__ */ jsx(Skeleton, { className: "h-8 w-full" }),
            /* @__PURE__ */ jsx(Skeleton, { className: "h-8 w-full" })
          ] })
        ] }),
        view === "error" && /* @__PURE__ */ jsx(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar o consumo", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }),
        view === "empty" && /* @__PURE__ */ jsx(EmptyState, { icon: BarChart3, title: "Nenhum uso do JEV neste per\xEDodo", description: "Selecione outro per\xEDodo ou outra chave para consultar o consumo.", actionLabel: "\xDAltimo m\xEAs", onAction: () => setRange(defaults) }),
        view === "data" && data && /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [
            /* @__PURE__ */ jsx(Metric, { label: "Tokens totais", value: data.totalTokens }),
            /* @__PURE__ */ jsx(Metric, { label: "Custo acumulado (USD)", value: data.costUsd, cost: true }),
            /* @__PURE__ */ jsx(Metric, { label: "Tokens de entrada conhecidos", value: data.inputTokens }),
            /* @__PURE__ */ jsx(Metric, { label: "Tokens de sa\xEDda conhecidos", value: data.outputTokens })
          ] }),
          /* @__PURE__ */ jsx(
            UsageBreakdownTable,
            {
              firstColumnLabel: "Recurso",
              rows: data.features.map((row) => ({ key: row.feature, ...row })),
              total: { requests: data.requests, inputTokens: data.inputTokens, outputTokens: data.outputTokens, totalTokens: data.totalTokens, costUsd: data.costUsd }
            }
          ),
          /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground", children: [
            data.requests.toLocaleString("pt-BR"),
            " chamada(s) \xB7 ",
            data.failedRequests.toLocaleString("pt-BR"),
            " falha(s) na requisi\xE7\xE3o"
          ] }),
          data.reconstructedRequests > 0 && /* @__PURE__ */ jsxs("p", { role: "note", className: "rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs text-muted-foreground", children: [
            "Parte deste consumo foi reconstru\xEDda por rateio; valores por per\xEDodo s\xE3o aproximados. ",
            data.reconstructedRequests.toLocaleString("pt-BR"),
            " registro(s) hist\xF3rico(s), sem separa\xE7\xE3o entre entrada e sa\xEDda."
          ] }),
          (data.missingTokenRequests > 0 || data.missingCostRequests > 0) && /* @__PURE__ */ jsxs("p", { role: "note", className: "text-xs text-muted-foreground", children: [
            "Totais parciais: ",
            data.missingTokenRequests,
            " registro(s) sem tokens totais e ",
            data.missingCostRequests,
            " sem custo. M\xE9tricas desconhecidas n\xE3o s\xE3o consideradas zero."
          ] })
        ] })
      ] }, view) })
    ] })
  ] });
}

export {
  JevUsageCard
};
