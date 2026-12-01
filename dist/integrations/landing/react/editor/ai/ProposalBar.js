"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AlertTriangle, Check, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "../../../../../react/ui/button.js";
import { useLandingAiContext } from "./BlockAiPopover.js";
/**
 * Barra da proposta do Designer de bloco sobre a prévia: "IA trabalhando" enquanto gera; pronta, a prévia já mostra o
 * elemento proposto e a barra oferece "Aplicar" e "Descartar". Com erro (falha, recusa ou geração interrompida), a barra
 * fica com o motivo (e a sugestão) até quem pediu escolher "Tentar de novo" (reabre o pedido no mesmo elemento) ou
 * "Fechar" — o pedido nunca some sem desfecho.
 */
export function ProposalBar({ onRetry }) {
    const ai = useLandingAiContext();
    const proposal = ai?.blockProposal;
    if (!ai || !proposal)
        return null;
    const item = proposal.itens[0];
    const working = proposal.status === "gerando" || proposal.status === "planejando";
    if (proposal.status === "erro") {
        return (_jsxs("div", { className: "pointer-events-auto absolute inset-x-0 top-3 z-10 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 rounded-lg border border-destructive/50 bg-popover px-3 py-2 text-sm shadow-lg", role: "alert", "data-testid": "landing-ai-proposal-error", children: [_jsx(AlertTriangle, { "aria-hidden": true, className: "size-4 shrink-0 text-destructive" }), _jsxs("span", { className: "min-w-0", children: [_jsx("strong", { children: item?.rotulo ?? "Elemento" }), ": ", proposal.mensagem ?? item?.erro ?? "A IA não conseguiu alterar o elemento.", item?.alternativa ? _jsxs("span", { className: "block text-xs text-muted-foreground", children: ["Sugest\u00E3o: ", item.alternativa] }) : null] }), _jsxs(Button, { type: "button", size: "sm", disabled: ai.busy || !item, onClick: (event) => {
                        const rect = event.currentTarget.getBoundingClientRect();
                        void ai.discard(proposal.id);
                        if (item)
                            onRetry?.(item.blocoId, proposal.pedido, { x: rect.left, y: rect.bottom + 4 });
                    }, children: [_jsx(RotateCcw, { "aria-hidden": true }), "Tentar de novo"] }), _jsxs(Button, { type: "button", size: "sm", variant: "outline", disabled: ai.busy, onClick: () => void ai.discard(proposal.id), children: [_jsx(X, { "aria-hidden": true }), "Fechar"] })] }));
    }
    return (_jsxs("div", { className: "pointer-events-auto absolute inset-x-0 top-3 z-10 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg", role: "status", "aria-live": "polite", children: [working ? _jsx(Loader2, { "aria-hidden": true, className: "size-4 animate-spin text-primary motion-reduce:animate-none" }) : _jsx(Sparkles, { "aria-hidden": true, className: "size-4 text-primary" }), _jsx("span", { className: "min-w-0", children: working ? (_jsxs(_Fragment, { children: ["IA trabalhando em ", _jsx("strong", { children: item?.rotulo }), "\u2026"] })) : (_jsxs(_Fragment, { children: ["Proposta da IA para ", _jsx("strong", { children: item?.rotulo }), " na pr\u00E9via."] })) }), working ? (_jsx(Button, { type: "button", size: "sm", variant: "outline", disabled: ai.busy, onClick: () => void ai.discard(proposal.id, "cancelada"), children: "Cancelar" })) : (_jsxs(_Fragment, { children: [_jsxs(Button, { type: "button", size: "sm", disabled: ai.busy, onClick: () => void ai.apply(proposal.id, null), children: [_jsx(Check, { "aria-hidden": true }), "Aplicar"] }), _jsxs(Button, { type: "button", size: "sm", variant: "outline", disabled: ai.busy, onClick: () => void ai.discard(proposal.id), children: [_jsx(X, { "aria-hidden": true }), "Descartar"] })] }))] }));
}
