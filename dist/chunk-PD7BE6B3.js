"use client";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "./chunk-MROGUQF5.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/list/TableAction.tsx
import { Bug, Eye, Link2, Pencil, Plus, PlugZap, Trash2 } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var ACTION_CONFIG = {
  edit: {
    icon: Pencil,
    title: "Editar",
    className: "text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/15"
  },
  create: {
    icon: Plus,
    title: "Criar",
    className: "text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/15"
  },
  delete: {
    icon: Trash2,
    title: "Excluir",
    className: "text-destructive hover:text-destructive hover:bg-destructive/10"
  },
  visualize: {
    icon: Eye,
    title: "Visualizar",
    className: "text-blue-400 hover:text-blue-300 hover:bg-blue-500/15"
  },
  test: {
    icon: PlugZap,
    title: "Testar conex\xE3o",
    className: "text-sky-400 hover:text-sky-300 hover:bg-sky-500/15"
  },
  debug: {
    icon: Bug,
    title: "Debug",
    className: "text-amber-400 hover:text-amber-300 hover:bg-amber-500/15"
  },
  link: {
    icon: Link2,
    title: "Vincular",
    className: "text-violet-400 hover:text-violet-300 hover:bg-violet-500/15"
  }
};
function TableAction({ type, onClick, disabled = false, disabledReason, size = "default" }) {
  const { icon: Icon, title, className } = ACTION_CONFIG[type];
  const action = /* @__PURE__ */ jsx(
    Button,
    {
      type: "button",
      variant: "ghost",
      size: "icon",
      onClick,
      disabled,
      title: disabledReason ?? title,
      "aria-label": title,
      className: cn(
        size === "sm" ? "h-7 w-7" : "h-9 w-9",
        "rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent",
        className
      ),
      children: /* @__PURE__ */ jsx(Icon, { className: size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4" })
    }
  );
  if (!disabled || !disabledReason) return action;
  return /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx("span", { className: "inline-flex", tabIndex: 0, "aria-label": disabledReason, children: action }) }),
    /* @__PURE__ */ jsx(TooltipContent, { children: /* @__PURE__ */ jsx("p", { children: disabledReason }) })
  ] }) });
}

export {
  TableAction
};
