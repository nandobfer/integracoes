"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { SubscriptionUsageHeader } from "../../../subscription-usage/components/SubscriptionUsageHeader.js";
import { formatGoDateTime, formatGoUsd } from "../../go-logic.js";
export { usageStatusLine as goStatusLine } from "../../../subscription-usage/cycle-logic.js";
/** Dica do "Renova em": data e hora e, na soma de assinaturas com ciclos diferentes, de qual chave é o ciclo (OPE-180). */
export function goRenewalTitle(data) {
    if (!data.cycle)
        return undefined;
    const base = `Renova em ${formatGoDateTime(data.cycle.endsAt)}`;
    return data.scope?.cyclesDiffer && data.scope.cycleKeyName ? `${base} — renovação mais próxima entre as assinaturas somadas (chave ${data.scope.cycleKeyName})` : base;
}
/** Cabeçalho da assinatura OpenCode Go (componente compartilhado) com o gasto real do ciclo discreto à direita. */
export function GoUsageHeader({ data }) {
    return (_jsx(SubscriptionUsageHeader, { view: data, label: "Uso do Go", renewalTitle: goRenewalTitle(data), aside: data.realCostUsd !== null && (_jsxs("p", { className: "pt-1 text-[11px] text-muted-foreground", title: "Soma do custo real por dia (usage/cost-by-day) desde o in\u00EDcio do ciclo. N\u00E3o \u00E9 o medidor da assinatura, que normaliza o custo pela cota de cada modelo.", children: ["Gasto real no ciclo: ", formatGoUsd(data.realCostUsd), data.realCostPartial && _jsx("span", { "data-go-cost-partial": true, children: " (parcial: o gasto de alguma assinatura n\u00E3o p\u00F4de ser lido)" })] })) }));
}
