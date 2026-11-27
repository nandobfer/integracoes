"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { aiAppName } from "../../../config.js";
import { OpencodeGoSubscriptionCard } from "../../opencode-quota/components/go/OpencodeGoSubscriptionCard.js";
import { SubscriptionUsageTab } from "./SubscriptionUsageTab.js";
/**
 * Aba Consumo do OpenCode Go (OPE-167): os filtros (período e chave, na URL) uma vez só, acima da
 * assinatura lida do Console e do uso medido do Opex — os dois cards leem os mesmos filtros.
 */
export function OpencodeGoUsageTab() {
    return (_jsx(SubscriptionUsageTab, { provider: "opencode-go", renderSubscription: (query) => _jsx(OpencodeGoSubscriptionCard, { query: query }), usageTitle: `Consumo do OpenCode Go pelo ${aiAppName()}`, usageDescription: `Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). O custo é o informado pelo Go em cada resposta: o que saiu da cota da assinatura mais o cobrado como Extra Usage. O histórico anterior ao início da medição não é somado.`, usageEmptyTitle: "Nenhum uso do OpenCode Go neste per\u00EDodo" }));
}
