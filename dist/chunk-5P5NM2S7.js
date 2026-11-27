"use client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "./chunk-JNEXLWXV.js";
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

// src/react/ui/run-now-button.tsx
import { Loader2, Play } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function RunNowButton({
  label,
  blockReason,
  pending,
  onClick,
  text = "Executar agora",
  icon: Icon = Play,
  className
}) {
  const button = /* @__PURE__ */ jsxs(Button, { type: "button", variant: "outline", size: "sm", className: cn("h-8 bg-transparent", className), onClick, disabled: pending || blockReason !== null, "aria-label": `${text}: ${label}`, children: [
    pending ? /* @__PURE__ */ jsx(Loader2, { className: "mr-1.5 h-3.5 w-3.5 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsx(Icon, { className: "mr-1.5 h-3.5 w-3.5", "aria-hidden": true }),
    text
  ] });
  if (!blockReason || pending) return button;
  return /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx("span", { tabIndex: 0, className: "inline-flex", "data-testid": "run-now-blocked", children: button }) }),
    /* @__PURE__ */ jsx(TooltipContent, { children: blockReason })
  ] }) });
}
function RunNowDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Executar agora",
  onConfirm,
  extraAction,
  children
}) {
  return /* @__PURE__ */ jsx(AlertDialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs(AlertDialogContent, { children: [
    /* @__PURE__ */ jsxs(AlertDialogHeader, { children: [
      /* @__PURE__ */ jsx(AlertDialogTitle, { children: title }),
      /* @__PURE__ */ jsx(AlertDialogDescription, { children: description })
    ] }),
    children,
    /* @__PURE__ */ jsxs(AlertDialogFooter, { children: [
      /* @__PURE__ */ jsx(AlertDialogCancel, { children: "Cancelar" }),
      extraAction ? /* @__PURE__ */ jsx(AlertDialogAction, { onClick: extraAction.onClick, children: extraAction.label }) : /* @__PURE__ */ jsx(AlertDialogAction, { onClick: onConfirm, children: confirmLabel })
    ] })
  ] }) });
}

export {
  RunNowButton,
  RunNowDialog
};
