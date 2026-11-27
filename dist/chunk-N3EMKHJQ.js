"use client";
import {
  SubscriptionUsageHeader
} from "./chunk-DNTRF5RY.js";

// src/integrations/ia/features/opencode-quota/components/go/GoUsageHeader.tsx
import { formatGoDateTime, formatGoUsd } from "@nandobfer/integracoes/modules/integrations/ia/features/opencode-quota/go-logic";
import { usageStatusLine } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/cycle-logic";
import { jsx, jsxs } from "react/jsx-runtime";
function goRenewalTitle(data) {
  if (!data.cycle) return void 0;
  const base = `Renova em ${formatGoDateTime(data.cycle.endsAt)}`;
  return data.scope?.cyclesDiffer && data.scope.cycleKeyName ? `${base} \u2014 renova\xE7\xE3o mais pr\xF3xima entre as assinaturas somadas (chave ${data.scope.cycleKeyName})` : base;
}
function GoUsageHeader({ data }) {
  return /* @__PURE__ */ jsx(
    SubscriptionUsageHeader,
    {
      view: data,
      label: "Uso do Go",
      renewalTitle: goRenewalTitle(data),
      aside: data.realCostUsd !== null && /* @__PURE__ */ jsxs("p", { className: "pt-1 text-[11px] text-muted-foreground", title: "Soma do custo real por dia (usage/cost-by-day) desde o in\xEDcio do ciclo. N\xE3o \xE9 o medidor da assinatura, que normaliza o custo pela cota de cada modelo.", children: [
        "Gasto real no ciclo: ",
        formatGoUsd(data.realCostUsd),
        data.realCostPartial && /* @__PURE__ */ jsx("span", { "data-go-cost-partial": true, children: " (parcial: o gasto de alguma assinatura n\xE3o p\xF4de ser lido)" })
      ] })
    }
  );
}

export {
  goRenewalTitle,
  GoUsageHeader,
  usageStatusLine
};
