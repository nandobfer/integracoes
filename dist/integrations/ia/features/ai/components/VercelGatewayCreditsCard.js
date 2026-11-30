"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { Wallet } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../../react/ui/card.js";
import { Skeleton } from "../../../../../react/ui/skeleton.js";
import { ErrorState } from "../../../../../react/feedback/ErrorState.js";
import { apiErrorMessage } from "../../../../../react/runtime.js";
import { formatUsd } from "../provider-usage.js";
import { useVercelGatewayCredits } from "../hooks/useAi.js";
const usd = (value) => (value === null ? "—" : formatUsd(value));
/**
 * Saldo de créditos e total usado do Vercel AI Gateway (OPE-230), somados entre TODAS as chaves cadastradas. Chaves
 * que não responderam ficam fora da soma e aparecem no aviso.
 */
export function VercelGatewayCreditsCard() {
    const credits = useVercelGatewayCredits();
    return (_jsxs(Card, { "data-slot": "vercel-gateway-credits", children: [_jsxs(CardHeader, { children: [_jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [_jsx(Wallet, { className: "h-4 w-4 text-primary", "aria-hidden": true }), "Cr\u00E9ditos do Vercel AI Gateway"] }), _jsx(CardDescription, { children: "Saldo e total j\u00E1 usado da conta, somados entre as chaves cadastradas (lidos do Gateway, sem gastar cr\u00E9ditos)." })] }), _jsx(CardContent, { children: credits.isLoading ? (_jsxs("div", { className: "grid gap-3 sm:grid-cols-2", children: [_jsx(Skeleton, { className: "h-16 w-full" }), _jsx(Skeleton, { className: "h-16 w-full" })] })) : credits.isError ? (_jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel ler os cr\u00E9ditos", description: apiErrorMessage(credits.error, "Tente novamente."), onRetry: () => void credits.refetch() })) : credits.data ? (_jsxs(motion.div, { initial: { opacity: 0, y: 4 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2 }, className: "space-y-3", children: [_jsxs("div", { className: "grid gap-3 sm:grid-cols-2", children: [_jsxs("div", { className: "rounded-md border p-3", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Saldo" }), _jsx("p", { className: "text-lg font-semibold tabular-nums", children: usd(credits.data.balance) })] }), _jsxs("div", { className: "rounded-md border p-3", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Total usado" }), _jsx("p", { className: "text-lg font-semibold tabular-nums", children: usd(credits.data.totalUsed) })] })] }), credits.data.keys.failures.length > 0 && (_jsxs("p", { className: "text-sm text-warning", role: "status", children: [credits.data.keys.ok, " de ", credits.data.keys.total, " chave(s) responderam; fora da soma: ", credits.data.keys.failures.map((failure) => `“${failure.name}” (${failure.message})`).join(", ")] }))] })) : null })] }));
}
