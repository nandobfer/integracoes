"use client";
import {
  useProviderUsage
} from "./chunk-4AXVBI25.js";
import {
  UsageFiltersBar
} from "./chunk-MXIXXCLP.js";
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

// src/integrations/ia/features/ai/components/ProviderUsageCard.tsx
import { useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { formatLogTimestamp } from "@nandobfer/integracoes/modules/core/log-format";
import { usageRangeQuery, withUsageKey } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/provider-usage";
import { jsx, jsxs } from "react/jsx-runtime";
function ProviderUsageCard({ provider, title, description, firstColumnLabel, emptyTitle, showCost = true, showCoverage = false, keyFilter, hideFilters = false }) {
  const reducedMotion = useReducedMotion();
  const { range, setRange, defaults } = useUsageRange();
  const usageKey = useUsageKeyFilter(keyFilter ?? null);
  const query = useMemo(() => withUsageKey(usageRangeQuery(range.usageFrom, range.usageTo), usageKey.value), [range.usageFrom, range.usageTo, usageKey.value]);
  const usage = useProviderUsage(provider, query);
  const data = usage.data;
  const view = query === null ? "invalid" : usage.isLoading ? "loading" : usage.isError ? "error" : !data?.rows.length ? "empty" : "data";
  const missing = data ? [
    data.missingInputRequests > 0 ? `${data.missingInputRequests.toLocaleString("pt-BR")} sem tokens de entrada` : null,
    data.missingOutputRequests > 0 ? `${data.missingOutputRequests.toLocaleString("pt-BR")} sem tokens de sa\xEDda` : null,
    data.missingTokenRequests > 0 ? `${data.missingTokenRequests.toLocaleString("pt-BR")} sem tokens totais` : null,
    showCost && data.missingCostRequests > 0 ? `${data.missingCostRequests.toLocaleString("pt-BR")} sem custo` : null
  ].filter((part) => part !== null) : [];
  const missingText = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} e ${missing[missing.length - 1]}` : missing[0];
  return /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx(BarChart3, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          title
        ] }),
        /* @__PURE__ */ jsx(UsageRefreshButton, { fetching: usage.isFetching, disabled: query === null, onClick: () => void usage.refetch() })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: description })
    ] }),
    /* @__PURE__ */ jsxs(CardContent, { className: "space-y-4", children: [
      !hideFilters && /* @__PURE__ */ jsx(UsageFiltersBar, { range, onRangeChange: setRange, keyFilter: keyFilter ? usageKey : null }),
      /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: /* @__PURE__ */ jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reducedMotion ? 0 : 0.15 }, children: [
        view === "invalid" && /* @__PURE__ */ jsx(ErrorState, { title: "Per\xEDodo inv\xE1lido", description: "Selecione datas v\xE1lidas, com in\xEDcio anterior ao fim.", onRetry: () => setRange(defaults) }),
        view === "loading" && /* @__PURE__ */ jsxs("div", { className: "space-y-2", role: "status", "aria-label": "Carregando consumo", children: [
          /* @__PURE__ */ jsx(Skeleton, { className: "h-10 w-full" }),
          /* @__PURE__ */ jsx(Skeleton, { className: "h-10 w-full" }),
          /* @__PURE__ */ jsx(Skeleton, { className: "h-10 w-full" })
        ] }),
        view === "error" && /* @__PURE__ */ jsx(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar o consumo", description: apiErrorMessage(usage.error, "Tente novamente."), onRetry: () => void usage.refetch() }),
        view === "empty" && /* @__PURE__ */ jsx(EmptyState, { icon: BarChart3, title: emptyTitle, description: keyFilter ? "Selecione outro per\xEDodo ou outra chave para consultar o consumo." : "Selecione outro per\xEDodo para consultar o consumo.", actionLabel: "\xDAltimo m\xEAs", onAction: () => setRange(defaults) }),
        view === "data" && data && /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsx(UsageBreakdownTable, { firstColumnLabel, rows: data.rows, total: data.total, showCost }),
          missing.length > 0 && /* @__PURE__ */ jsxs("p", { role: "note", className: "text-xs text-muted-foreground", children: [
            "Totais parciais: ",
            missingText,
            ". M\xE9tricas desconhecidas n\xE3o s\xE3o consideradas zero."
          ] }),
          showCoverage && data.coverageFrom && /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground", children: [
            "Medi\xE7\xE3o iniciada em ",
            formatLogTimestamp(data.coverageFrom).slice(0, 16),
            "."
          ] })
        ] })
      ] }, view) })
    ] })
  ] });
}

export {
  ProviderUsageCard
};
