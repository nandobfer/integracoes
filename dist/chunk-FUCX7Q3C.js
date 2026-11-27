"use client";
import {
  cardMotion
} from "./chunk-5T6WZNXN.js";
import {
  Switch
} from "./chunk-OHUTAFYH.js";
import {
  FORM_GRID_WIDE
} from "./chunk-FLCLNWN5.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-Q6OH4OCE.js";
import {
  Label
} from "./chunk-O6BIWLBV.js";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";

// src/react/central/detail/GeneralCard.tsx
import { motion } from "framer-motion";
import { Bug } from "lucide-react";
import { INTEGRATION_ENVIRONMENT_LABELS } from "@nandobfer/integracoes/modules/index";
import { jsx, jsxs } from "react/jsx-runtime";
function GeneralCard({ draft, setDraft, readOnly }) {
  return /* @__PURE__ */ jsx(motion.div, { ...cardMotion, children: /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsx(CardHeader, { children: /* @__PURE__ */ jsx(CardTitle, { className: "text-base", children: "Geral" }) }),
    /* @__PURE__ */ jsxs(CardContent, { className: FORM_GRID_WIDE, children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsx(Label, { children: "Ambiente" }),
        /* @__PURE__ */ jsxs(
          Select,
          {
            value: draft.environment,
            onValueChange: (environment) => setDraft({ ...draft, environment }),
            disabled: readOnly,
            children: [
              /* @__PURE__ */ jsx(SelectTrigger, { "aria-label": "Ambiente", children: /* @__PURE__ */ jsx(SelectValue, {}) }),
              /* @__PURE__ */ jsx(SelectContent, { children: Object.keys(INTEGRATION_ENVIRONMENT_LABELS).map((env) => /* @__PURE__ */ jsx(SelectItem, { value: env, children: INTEGRATION_ENVIRONMENT_LABELS[env] }, env)) })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxs(Label, { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx(Bug, { className: "h-3.5 w-3.5 text-amber-600" }),
          " Modo debug"
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex h-10 items-center gap-3", children: [
          /* @__PURE__ */ jsx(
            Switch,
            {
              checked: draft.debugMode,
              onCheckedChange: (debugMode) => setDraft({ ...draft, debugMode }),
              disabled: readOnly,
              "aria-label": "Modo debug"
            }
          ),
          /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: "Registra chamadas, eventos e etapas (retidos por 48h)" })
        ] })
      ] })
    ] })
  ] }) });
}

export {
  GeneralCard
};
