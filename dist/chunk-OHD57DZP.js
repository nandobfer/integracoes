"use client";
import {
  IconAction
} from "./chunk-AALYDFFK.js";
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
  Label
} from "./chunk-O6BIWLBV.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";

// src/react/central/TokenField.tsx
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, KeyRound, RefreshCcw } from "lucide-react";
import { toast } from "sonner";
import { jsx, jsxs } from "react/jsx-runtime";
function generateApiToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function TokenField({ field, value, onChange, disabled, hasSavedValue }) {
  const inputId = `field-${field.key}`;
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Token copiado");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("N\xE3o foi poss\xEDvel copiar o token");
    }
  };
  const regenerate = () => {
    onChange(generateApiToken());
    setConfirming(false);
    toast.info("Novo token gerado. Salve para aplicar.");
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsxs(Label, { htmlFor: inputId, className: "flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsx(KeyRound, { className: "h-3.5 w-3.5 text-muted-foreground" }),
      field.label,
      field.required && /* @__PURE__ */ jsx("span", { className: "text-destructive", children: "*" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
      /* @__PURE__ */ jsx(
        Input,
        {
          id: inputId,
          value,
          onChange: (event) => onChange(event.target.value),
          disabled,
          spellCheck: false,
          autoComplete: "off",
          className: "font-mono text-xs"
        }
      ),
      /* @__PURE__ */ jsx(
        IconAction,
        {
          label: "Copiar",
          className: "h-10 w-10",
          onClick: () => void copy(),
          disabled: !value,
          icon: /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: /* @__PURE__ */ jsx(
            motion.span,
            {
              initial: { scale: 0.6, opacity: 0 },
              animate: { scale: 1, opacity: 1 },
              exit: { scale: 0.6, opacity: 0 },
              transition: { duration: 0.15 },
              className: "inline-flex",
              children: copied ? /* @__PURE__ */ jsx(Check, { className: "h-4 w-4 text-emerald-600" }) : /* @__PURE__ */ jsx(Copy, { className: "h-4 w-4" })
            },
            copied ? "ok" : "copy"
          ) })
        }
      ),
      /* @__PURE__ */ jsx(
        IconAction,
        {
          label: "Gerar novo token",
          className: "h-10 w-10",
          onClick: () => hasSavedValue ? setConfirming(true) : regenerate(),
          disabled,
          icon: /* @__PURE__ */ jsx(RefreshCcw, { className: "h-4 w-4" })
        }
      )
    ] }),
    field.description && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: field.description }),
    /* @__PURE__ */ jsx(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: /* @__PURE__ */ jsxs(AlertDialogContent, { children: [
      /* @__PURE__ */ jsxs(AlertDialogHeader, { children: [
        /* @__PURE__ */ jsx(AlertDialogTitle, { children: "Gerar novo token?" }),
        /* @__PURE__ */ jsx(AlertDialogDescription, { children: "Ao salvar, o token atual deixa de funcionar e os clientes que o usam precisar\xE3o receber o novo." })
      ] }),
      /* @__PURE__ */ jsxs(AlertDialogFooter, { children: [
        /* @__PURE__ */ jsx(AlertDialogCancel, { children: "Cancelar" }),
        /* @__PURE__ */ jsx(AlertDialogAction, { onClick: regenerate, children: "Gerar novo token" })
      ] })
    ] }) })
  ] });
}

export {
  generateApiToken,
  TokenField
};
