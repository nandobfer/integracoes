"use client";
import {
  CustomProviderDialog
} from "./chunk-7DFWCVTM.js";
import {
  useAiCustomProvidersRealtime
} from "./chunk-TWHTUYSI.js";
import {
  TableAction
} from "./chunk-PD7BE6B3.js";
import {
  IntegrationTestDialog
} from "./chunk-6AQYE6VH.js";
import {
  useIntegrationStatusLive
} from "./chunk-CI2JFA3E.js";
import {
  Badge
} from "./chunk-QFALXYMY.js";
import {
  IntegrationStatusDot
} from "./chunk-WU635FH7.js";
import {
  ErrorState
} from "./chunk-3POOQQJY.js";
import {
  Skeleton
} from "./chunk-MUSBIDLS.js";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";
import {
  useIntegrations
} from "./chunk-G3VHPUDQ.js";
import {
  useIntegrationsRegistry
} from "./chunk-BKTMTSRT.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/integrations/ia/features/ai/components/AiProvidersTab.tsx
import { useState } from "react";
import Link from "next/link.js";
import { motion } from "framer-motion";
import { ChevronRight, Plus } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function AiProvidersTab() {
  const registry = useIntegrationsRegistry();
  const { data = [], isLoading, isError, refetch } = useIntegrations();
  const providers = data.filter((integration) => integration.parent === "ai");
  const [testing, setTesting] = useState(null);
  const [adding, setAdding] = useState(false);
  useIntegrationStatusLive(providers.map((provider) => provider.id));
  useAiCustomProvidersRealtime();
  return /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsx(CardTitle, { className: "text-base", children: "Provedores" }),
        /* @__PURE__ */ jsx(CardDescription, { children: "Configure cada provedor na pr\xF3pria p\xE1gina. As features escolhem entre os provedores conectados." })
      ] }),
      /* @__PURE__ */ jsxs(Button, { type: "button", size: "sm", className: "shrink-0 gap-1.5", onClick: () => setAdding(true), children: [
        /* @__PURE__ */ jsx(Plus, { className: "h-4 w-4", "aria-hidden": true }),
        "Adicionar provedor customizado"
      ] })
    ] }),
    /* @__PURE__ */ jsx(CardContent, { className: "p-0", children: isLoading ? /* @__PURE__ */ jsxs("div", { className: "space-y-2 p-4", children: [
      /* @__PURE__ */ jsx(Skeleton, { className: "h-14 w-full" }),
      /* @__PURE__ */ jsx(Skeleton, { className: "h-14 w-full" })
    ] }) : isError ? /* @__PURE__ */ jsx(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar os provedores", description: "Tente novamente.", onRetry: () => void refetch() }) : /* @__PURE__ */ jsx(motion.ul, { initial: "hidden", animate: "visible", variants: { visible: { transition: { staggerChildren: 0.05 } } }, className: "divide-y border-t", children: providers.map((provider) => /* @__PURE__ */ jsxs(motion.li, { variants: { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } }, transition: { duration: 0.2 }, className: "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50", children: [
      /* @__PURE__ */ jsx(IntegrationStatusDot, { health: provider.health }),
      /* @__PURE__ */ jsxs(Link, { href: registry.path(provider.id), className: "group flex min-w-0 flex-1 items-center gap-3", children: [
        /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-2 font-medium", children: [
            provider.name,
            !provider.configured && /* @__PURE__ */ jsx(Badge, { variant: "outline", className: "text-[10px] font-normal text-muted-foreground", children: "N\xE3o configurado" })
          ] }),
          /* @__PURE__ */ jsx("span", { className: "block truncate text-xs text-muted-foreground", title: provider.description, children: provider.description })
        ] }),
        /* @__PURE__ */ jsx(ChevronRight, { className: "h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5", "aria-hidden": true })
      ] }),
      /* @__PURE__ */ jsx(TableAction, { type: "test", onClick: () => setTesting(provider.id) })
    ] }, provider.id)) }) }),
    /* @__PURE__ */ jsx(IntegrationTestDialog, { integrationId: testing, onOpenChange: (open) => !open && setTesting(null) }),
    /* @__PURE__ */ jsx(CustomProviderDialog, { target: null, open: adding, onOpenChange: setAdding })
  ] });
}

export {
  AiProvidersTab
};
