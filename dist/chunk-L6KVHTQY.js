"use client";
import {
  InDevelopmentBadge
} from "./chunk-K4Y423H6.js";
import {
  CadastroTableSkeleton
} from "./chunk-QV3RMGKH.js";
import {
  useTopLevelIntegrations
} from "./chunk-PO3RHMQR.js";
import {
  CadastroHeader
} from "./chunk-DRA3MBIT.js";
import {
  CadastroTableCard
} from "./chunk-DBD6BAFO.js";
import {
  IntegrationRowActions
} from "./chunk-5SBAVTFN.js";
import {
  IntegrationActionDialogs,
  useIntegrationActionDialogs
} from "./chunk-3DT2SRPC.js";
import {
  Badge
} from "./chunk-QFALXYMY.js";
import {
  EnvironmentBadge,
  IntegrationStatusDot
} from "./chunk-WU635FH7.js";
import {
  useIntegrationsRegistry
} from "./chunk-BKTMTSRT.js";

// src/react/central/IntegrationList.tsx
import Link from "next/link.js";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function IntegrationList() {
  const { integrations, isLoading, isError } = useTopLevelIntegrations();
  const inDevelopment = useIntegrationsRegistry().inDevelopment();
  const dialogs = useIntegrationActionDialogs();
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-6", children: [
    /* @__PURE__ */ jsx(
      CadastroHeader,
      {
        title: "Integra\xE7\xF5es",
        description: "Servi\xE7os usados pelo app: status da conex\xE3o, configura\xE7\xE3o e logs de debug"
      }
    ),
    /* @__PURE__ */ jsx(CadastroTableCard, { children: isLoading ? /* @__PURE__ */ jsx(CadastroTableSkeleton, { columns: 4, rows: 6 }) : isError ? /* @__PURE__ */ jsx("p", { className: "p-6 text-center text-sm text-destructive", children: "N\xE3o foi poss\xEDvel carregar as integra\xE7\xF5es." }) : /* @__PURE__ */ jsxs(
      motion.ul,
      {
        initial: "hidden",
        animate: "visible",
        variants: { visible: { transition: { staggerChildren: 0.04 } } },
        className: "divide-y",
        children: [
          integrations.map((integration) => /* @__PURE__ */ jsxs(
            motion.li,
            {
              variants: { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } },
              transition: { duration: 0.25, ease: "easeOut" },
              className: "flex items-center gap-3 py-3 transition-colors hover:bg-muted/50",
              children: [
                /* @__PURE__ */ jsx(IntegrationStatusDot, { health: integration.health }),
                /* @__PURE__ */ jsxs(Link, { href: integration.path, className: "group flex min-w-0 flex-1 items-center gap-3", children: [
                  /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxs("span", { className: "flex flex-wrap items-center gap-2 font-medium", children: [
                      integration.name,
                      /* @__PURE__ */ jsx(EnvironmentBadge, { environment: integration.environment }),
                      !integration.configured && /* @__PURE__ */ jsx(Badge, { variant: "outline", className: "text-[10px] font-normal text-muted-foreground", children: "N\xE3o configurado" })
                    ] }),
                    /* @__PURE__ */ jsx("span", { className: "block truncate text-xs text-muted-foreground", title: integration.description, children: integration.description })
                  ] }),
                  /* @__PURE__ */ jsx(ChevronRight, { className: "h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5", "aria-hidden": true })
                ] }),
                /* @__PURE__ */ jsx(IntegrationRowActions, { integration, onTest: () => dialogs.openTest(integration.id), onDebug: () => dialogs.openDebug(integration.id) })
              ]
            },
            integration.id
          )),
          inDevelopment.map((item) => /* @__PURE__ */ jsxs(
            motion.li,
            {
              variants: { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } },
              transition: { duration: 0.25, ease: "easeOut" },
              className: "flex items-center gap-3 py-3 opacity-70",
              "aria-disabled": "true",
              children: [
                /* @__PURE__ */ jsx("span", { className: "inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground/30", "aria-hidden": true }),
                /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsx("p", { className: "font-medium text-muted-foreground", children: item.name }),
                  /* @__PURE__ */ jsx("p", { className: "truncate text-xs text-muted-foreground", title: item.description, children: item.description })
                ] }),
                /* @__PURE__ */ jsx(InDevelopmentBadge, {})
              ]
            },
            item.id
          ))
        ]
      }
    ) }),
    /* @__PURE__ */ jsx(IntegrationActionDialogs, { state: dialogs })
  ] });
}

export {
  IntegrationList
};
