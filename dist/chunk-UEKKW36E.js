"use client";
import {
  DebugToggleButton
} from "./chunk-ASBERBYU.js";
import {
  IntegrationStatusDot
} from "./chunk-WU635FH7.js";
import {
  useIntegrationName
} from "./chunk-G3VHPUDQ.js";
import {
  useIntegrationsRegistry
} from "./chunk-BKTMTSRT.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/react/central/detail/DetailHeader.tsx
import Link from "next/link.js";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { formatLogTimestamp } from "@nandobfer/integracoes/modules/core/log-format";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function DetailHeader({ def, data, hasAnySecret }) {
  const registry = useIntegrationsRegistry();
  const parentName = useIntegrationName(def.parent ?? "");
  const back = def.parent ? { href: registry.path(def.parent), label: `Voltar para ${parentName}` } : { href: registry.basePath, label: "Voltar para Integra\xE7\xF5es" };
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs(motion.div, { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, className: "flex items-start gap-3", children: [
      /* @__PURE__ */ jsx(Button, { asChild: true, variant: "ghost", size: "icon", className: "mt-0.5", "aria-label": back.label, children: /* @__PURE__ */ jsx(Link, { href: back.href, children: /* @__PURE__ */ jsx(ArrowLeft, { className: "h-4 w-4" }) }) }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsxs("h1", { className: "flex items-center gap-3 text-lg font-semibold md:text-2xl", children: [
          def.name,
          /* @__PURE__ */ jsx(IntegrationStatusDot, { health: data.health })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: def.description }),
        data.updatedAt && /* @__PURE__ */ jsxs("p", { className: "mt-1 text-xs text-muted-foreground", children: [
          "\xDAltima altera\xE7\xE3o em ",
          formatLogTimestamp(data.updatedAt).slice(0, 16)
        ] })
      ] }),
      /* @__PURE__ */ jsx(DebugToggleButton, {})
    ] }),
    /* @__PURE__ */ jsx(AnimatePresence, { children: hasAnySecret && !data.encryptionKeyConfigured && /* @__PURE__ */ jsxs(
      motion.div,
      {
        initial: { opacity: 0, height: 0 },
        animate: { opacity: 1, height: "auto" },
        exit: { opacity: 0, height: 0 },
        className: "flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
        children: [
          /* @__PURE__ */ jsx(AlertTriangle, { className: "mt-0.5 h-4 w-4 shrink-0" }),
          "Chave de criptografia ausente no servidor (INTEGRATIONS_ENCRYPTION_KEY). Os campos privados continuam sendo lidos do .env e n\xE3o podem ser alterados por aqui."
        ]
      }
    ) })
  ] });
}

export {
  DetailHeader
};
