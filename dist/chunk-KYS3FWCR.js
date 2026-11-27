"use client";
import {
  CreditsFields,
  SubscriptionFields
} from "./chunk-4P3L3X3L.js";
import {
  useUpdateAiKeyBilling
} from "./chunk-F33PUBEQ.js";
import {
  OptionTabs
} from "./chunk-VTIP7SLE.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "./chunk-Y7LKQC6G.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/integrations/ia/features/ai/components/api-keys/ApiKeyBillingDialog.tsx
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { AI_BILLING_MODE_LABELS, AI_BILLING_MODES, aiKeyBillingSchema } from "@nandobfer/integracoes/modules/integrations/ia/features/ai-billing/schemas";
import { jsx, jsxs } from "react/jsx-runtime";
var MODE_OPTIONS = AI_BILLING_MODES.map((value) => ({ value, label: AI_BILLING_MODE_LABELS[value] }));
var MODE_HELP = {
  usage: "O custo efetivo \xE9 o custo de tabela de cada chamada.",
  subscription: "A mensalidade \xE9 rateada por dia e dividida pelo uso total da assinatura no dia (o uso fora do app tamb\xE9m consome o plano). Chaves da mesma conta contam a mensalidade uma vez.",
  credits: "O custo efetivo \xE9 o custo de tabela \xD7 (valor pago \xF7 valor de face). Fora da validade ou com os cr\xE9ditos esgotados, vale o custo de tabela."
};
function billingDefaults(mode, current) {
  if (current?.mode === mode) return current;
  if (mode === "subscription") return { mode, amount: 10, currency: "USD", renewalDay: (/* @__PURE__ */ new Date()).getDate(), iofPercent: null };
  if (mode === "credits") return { mode, faceValueUsd: 100, paidAmount: 0, paidCurrency: "USD", startsAt: null, expiresAt: null, exhaustedAt: null };
  return { mode: "usage" };
}
function ApiKeyBillingDialog({ provider, target, open, onOpenChange }) {
  const save = useUpdateAiKeyBilling(provider);
  const form = useForm({ resolver: zodResolver(aiKeyBillingSchema), mode: "onChange", defaultValues: target?.billing ?? { mode: "usage" } });
  const values = useWatch({ control: form.control });
  const errors = form.formState.errors;
  useEffect(() => {
    if (open) form.reset(target?.billing ?? { mode: "usage" });
  }, [open, target, form]);
  const changeMode = (mode) => form.reset(billingDefaults(mode, target?.billing ?? null), { keepDefaultValues: true });
  const submit = form.handleSubmit(async (billing) => {
    if (!target) return;
    const done = await save.mutateAsync({ id: target.id, billing }).then(() => true, () => false);
    if (done) onOpenChange(false);
  });
  return /* @__PURE__ */ jsx(Dialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs(DialogContent, { className: "sm:max-w-xl", children: [
    /* @__PURE__ */ jsxs(DialogHeader, { children: [
      /* @__PURE__ */ jsxs(DialogTitle, { children: [
        "Plano de cobran\xE7a",
        target ? ` \u2014 ${target.name}` : ""
      ] }),
      /* @__PURE__ */ jsx(DialogDescription, { children: "Define o custo efetivo das chamadas que esta chave atender." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsx(OptionTabs, { id: "billing-mode", options: MODE_OPTIONS, value: values.mode, onChange: changeMode, className: "w-full" }),
      /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: /* @__PURE__ */ jsxs(motion.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.18 }, className: "space-y-4", children: [
        /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: MODE_HELP[values.mode] }),
        values.mode === "subscription" ? /* @__PURE__ */ jsx(SubscriptionFields, { control: form.control, errors, currency: values.currency ?? "USD" }) : null,
        values.mode === "credits" ? /* @__PURE__ */ jsx(CreditsFields, { control: form.control, errors, paidCurrency: values.paidCurrency ?? "USD" }) : null
      ] }, values.mode) })
    ] }),
    /* @__PURE__ */ jsxs(DialogFooter, { children: [
      /* @__PURE__ */ jsx(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), disabled: save.isPending, children: "Cancelar" }),
      /* @__PURE__ */ jsxs(Button, { type: "button", className: "gap-1.5", disabled: save.isPending || !target, onClick: () => void submit(), children: [
        save.isPending && /* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin", "aria-hidden": true }),
        "Salvar plano"
      ] })
    ] })
  ] }) });
}

export {
  billingDefaults,
  ApiKeyBillingDialog
};
