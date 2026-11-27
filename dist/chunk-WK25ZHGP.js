"use client";
import {
  usePageVirtualizer
} from "./chunk-AILRDINX.js";
import {
  EmptyState
} from "./chunk-5LYPY55K.js";
import {
  ErrorState
} from "./chunk-3POOQQJY.js";
import {
  useAiModels,
  useRefreshAiModels
} from "./chunk-D47UUBFR.js";
import {
  Skeleton
} from "./chunk-MUSBIDLS.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  apiErrorMessage
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/components/AiModelsCard.tsx
import { useMemo, useState } from "react";
import Fuse from "fuse.js";
import { motion } from "framer-motion";
import { Cpu, RefreshCw, Search } from "lucide-react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var ROW_HEIGHT = 52;
function AiModelsCard({ provider, dirty }) {
  const models = useAiModels(provider, !dirty);
  const refresh = useRefreshAiModels(provider);
  const [term, setTerm] = useState("");
  const fuse = useMemo(() => new Fuse(models.data ?? [], { keys: ["name", "id", "group"], threshold: 0.35, ignoreLocation: true }), [models.data]);
  const visible = term.trim() ? fuse.search(term.trim()).map((result) => result.item) : models.data ?? [];
  const { anchorRef, items, padTop, padBottom } = usePageVirtualizer({ count: visible.length, estimateSize: ROW_HEIGHT });
  return /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxs(CardTitle, { className: "text-base", children: [
          "Modelos dispon\xEDveis",
          models.data ? /* @__PURE__ */ jsx("span", { className: "ml-2 font-mono text-xs text-muted-foreground", children: models.data.length }) : null
        ] }),
        /* @__PURE__ */ jsx(CardDescription, { children: "Os modelos s\xE3o escolhidos em cada feature (aba da p\xE1gina Intelig\xEAncia Artificial)." })
      ] }),
      /* @__PURE__ */ jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "gap-1.5", onClick: () => void refresh(), disabled: dirty || models.isFetching, children: [
        /* @__PURE__ */ jsx(motion.span, { animate: { rotate: models.isFetching ? 360 : 0 }, transition: models.isFetching ? { repeat: Infinity, duration: 0.9, ease: "linear" } : { duration: 0.2 }, className: "inline-flex", children: /* @__PURE__ */ jsx(RefreshCw, { className: "h-4 w-4", "aria-hidden": true }) }),
        "Atualizar"
      ] })
    ] }),
    /* @__PURE__ */ jsx(CardContent, { className: "space-y-3", children: dirty ? /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: "Salve as altera\xE7\xF5es para listar os modelos com a nova configura\xE7\xE3o." }) : models.isLoading ? /* @__PURE__ */ jsx(Skeleton, { className: "h-40 w-full" }) : models.isError ? /* @__PURE__ */ jsx(ErrorState, { title: "N\xE3o foi poss\xEDvel listar os modelos", description: apiErrorMessage(models.error, "Confira a configura\xE7\xE3o e teste a conex\xE3o."), onRetry: () => void models.refetch() }) : (models.data ?? []).length === 0 ? /* @__PURE__ */ jsx(EmptyState, { icon: Cpu, title: "Nenhum modelo dispon\xEDvel", description: "Conecte um provedor ou habilite modelos no servi\xE7o." }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground", "aria-hidden": true }),
        /* @__PURE__ */ jsx(Input, { value: term, onChange: (event) => setTerm(event.target.value), placeholder: "Buscar modelo", "aria-label": "Buscar modelo", className: "pl-9" })
      ] }),
      /* @__PURE__ */ jsxs("div", { ref: anchorRef, className: "rounded-md border", role: "list", "aria-label": "Modelos", children: [
        visible.length === 0 && /* @__PURE__ */ jsx("p", { className: "p-4 text-center text-sm text-muted-foreground", children: "Nenhum modelo encontrado" }),
        /* @__PURE__ */ jsx("div", { style: { paddingTop: padTop, paddingBottom: padBottom }, children: items.map((item) => {
          const model = visible[item.index];
          if (!model) return null;
          return /* @__PURE__ */ jsx(ModelRow, { model }, model.id);
        }) })
      ] })
    ] }) })
  ] });
}
function ModelRow({ model }) {
  return /* @__PURE__ */ jsxs("div", { role: "listitem", className: "flex items-center gap-3 border-b px-3 last:border-b-0", style: { height: ROW_HEIGHT }, children: [
    /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsx("span", { className: "block truncate text-sm font-medium", children: model.name }),
      /* @__PURE__ */ jsx("span", { className: "block truncate font-mono text-[11px] text-muted-foreground", children: model.id })
    ] }),
    model.variants.length > 0 && /* @__PURE__ */ jsx("span", { className: "hidden shrink-0 text-[11px] text-muted-foreground sm:inline", children: model.variants.join(" \xB7 ") }),
    model.contextWindow && /* @__PURE__ */ jsxs("span", { className: "shrink-0 font-mono text-[11px] text-muted-foreground", children: [
      Math.round(model.contextWindow / 1e3),
      "k"
    ] }),
    model.free && /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded bg-primary/15 px-1.5 text-[10px] font-medium text-primary", children: "gr\xE1tis" })
  ] });
}

export {
  AiModelsCard
};
