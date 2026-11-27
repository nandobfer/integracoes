"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { aiAppName } from "../../../config.js";
import { CommandCodeSubscriptionCard } from "../../command-code-usage/components/CommandCodeSubscriptionCard.js";
import { SubscriptionUsageTab } from "./SubscriptionUsageTab.js";
/**
 * Aba Consumo do Command Code (OPE-190): os filtros (período e chave, na URL) uma vez só, acima da assinatura lida
 * da API da CLI e do uso medido do Opex. Se a assinatura não for legível, o consumo do Opex continua abaixo.
 */
export function CommandCodeUsageTab() {
    return (_jsx(SubscriptionUsageTab, { provider: "command-code", renderSubscription: (query) => _jsx(CommandCodeSubscriptionCard, { query: query }), usageTitle: `Consumo do Command Code pelo ${aiAppName()}`, usageDescription: `Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). O Command Code não informa custo por requisição: a tela mostra apenas tokens. O histórico anterior ao início da medição não é somado.`, usageEmptyTitle: "Nenhum uso do Command Code neste per\u00EDodo" }));
}
