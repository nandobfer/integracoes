"use client";
import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { Button } from "../../../../../../react/ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../../../react/ui/dialog.js";
import { OptionTabs } from "../../../../../../react/ui/option-tabs.js";
import { AI_BILLING_MODE_LABELS, AI_BILLING_MODES, aiKeyBillingSchema } from "../../../ai-billing/schemas.js";
import { useUpdateAiKeyBilling } from "../../hooks/useAiApiKeys.js";
import { CreditsFields, SubscriptionFields } from "./ApiKeyBillingFields.js";
const MODE_OPTIONS = AI_BILLING_MODES.map((value) => ({ value, label: AI_BILLING_MODE_LABELS[value] }));
const MODE_HELP = {
    usage: "O custo efetivo é o custo de tabela de cada chamada.",
    subscription: "A mensalidade é rateada por dia e dividida pelo uso total da assinatura no dia (o uso fora do app também consome o plano). Chaves da mesma conta contam a mensalidade uma vez.",
    credits: "O custo efetivo é o custo de tabela × (valor pago ÷ valor de face). Fora da validade ou com os créditos esgotados, vale o custo de tabela.",
};
/** Valores iniciais de cada modalidade (mantém o plano salvo quando a modalidade é a mesma). */
export function billingDefaults(mode, current) {
    if (current?.mode === mode)
        return current;
    if (mode === "subscription")
        return { mode, amount: 10, currency: "USD", renewalDay: new Date().getDate(), iofPercent: null };
    if (mode === "credits")
        return { mode, faceValueUsd: 100, paidAmount: 0, paidCurrency: "USD", startsAt: null, expiresAt: null, exhaustedAt: null };
    return { mode: "usage" };
}
/**
 * Plano de cobrança da chave (OPE-203): Pago por uso, Assinatura ou Créditos. Sem `<form>` (o diálogo é filho do
 * formulário da página); o envio é por botão. Trocar o plano recalcula o custo efetivo; o custo de tabela não muda.
 */
export function ApiKeyBillingDialog({ provider, target, open, onOpenChange }) {
    const save = useUpdateAiKeyBilling(provider);
    const form = useForm({ resolver: zodResolver(aiKeyBillingSchema), mode: "onChange", defaultValues: target?.billing ?? { mode: "usage" } });
    const values = useWatch({ control: form.control });
    const errors = form.formState.errors;
    useEffect(() => {
        if (open)
            form.reset(target?.billing ?? { mode: "usage" });
    }, [open, target, form]);
    const changeMode = (mode) => form.reset(billingDefaults(mode, target?.billing ?? null), { keepDefaultValues: true });
    const submit = form.handleSubmit(async (billing) => {
        if (!target)
            return;
        const done = await save.mutateAsync({ id: target.id, billing }).then(() => true, () => false);
        if (done)
            onOpenChange(false);
    });
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { className: "sm:max-w-xl", children: [_jsxs(DialogHeader, { children: [_jsxs(DialogTitle, { children: ["Plano de cobran\u00E7a", target ? ` — ${target.name}` : ""] }), _jsx(DialogDescription, { children: "Define o custo efetivo das chamadas que esta chave atender." })] }), _jsxs("div", { className: "space-y-4", children: [_jsx(OptionTabs, { id: "billing-mode", options: MODE_OPTIONS, value: values.mode, onChange: changeMode, className: "w-full" }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsxs(motion.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.18 }, className: "space-y-4", children: [_jsx("p", { className: "text-sm text-muted-foreground", children: MODE_HELP[values.mode] }), values.mode === "subscription" ? _jsx(SubscriptionFields, { control: form.control, errors: errors, currency: values.currency ?? "USD" }) : null, values.mode === "credits" ? _jsx(CreditsFields, { control: form.control, errors: errors, paidCurrency: values.paidCurrency ?? "USD" }) : null] }, values.mode) })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), disabled: save.isPending, children: "Cancelar" }), _jsxs(Button, { type: "button", className: "gap-1.5", disabled: save.isPending || !target, onClick: () => void submit(), children: [save.isPending && _jsx(Loader2, { className: "h-4 w-4 animate-spin", "aria-hidden": true }), "Salvar plano"] })] })] }) }));
}
