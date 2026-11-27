"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { aiAppName } from "../../../config.js";
import { ProviderUsageCard } from "./ProviderUsageCard.js";
/** Painel de consumo do OpenCode: uso medido separado por origem (feature, refinamento, mesa) e total. */
export function OpencodeUsageCard() {
    return (_jsx(ProviderUsageCard, { provider: "opencode", title: "Consumo do OpenCode", description: `Uso originado pelo ${aiAppName()}, separado por origem (features de IA, refinamentos e mesas de desenvolvimento). A medição começou com este painel: o consumo anterior não é somado.`, firstColumnLabel: "Origem", emptyTitle: "Nenhum uso do OpenCode neste per\u00EDodo", showCoverage: true }));
}
