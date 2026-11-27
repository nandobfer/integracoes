"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { OptionTabs } from "../../../../../react/ui/option-tabs.js";
import { getAiProvider } from "../../../ai/providers.js";
/**
 * Seletor de provedor das features de IA: só os conectados podem ser escolhidos (os demais ficam
 * desabilitados com "X: não conectado"). Compartilhado por `/integracoes/ia`, Agente Opex, Agente
 * Mentor e a aba Provedores do Engramind.
 */
export function AiProviderTabs({ id, providers, allowed, value, onChange, extraOptions = [], emptyText, disabled }) {
    const anyConnected = allowed.some((providerId) => providers.find((item) => item.id === providerId)?.connected);
    if (emptyText && !anyConnected && extraOptions.length === 0)
        return _jsx("p", { className: "rounded-md border border-dashed p-3 text-sm text-muted-foreground", children: emptyText });
    const extra = (position) => extraOptions.filter((option) => (option.position ?? "start") === position).map((option) => ({ value: option.value, label: option.label, tooltip: option.tooltip }));
    const options = [
        ...extra("start"),
        ...allowed.map((providerId) => {
            const connected = providers.find((item) => item.id === providerId)?.connected === true;
            const name = getAiProvider(providerId).name;
            return { value: providerId, label: name, disabled: !connected, title: connected ? undefined : `${name}: não conectado` };
        }),
        ...extra("end"),
    ];
    return _jsx(OptionTabs, { id: id, options: options, value: value ?? "", onChange: onChange, disabled: disabled, className: "w-full flex-wrap" });
}
