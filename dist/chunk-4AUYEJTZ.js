"use client";
import {
  OptionTabs
} from "./chunk-VTIP7SLE.js";

// src/integrations/ia/features/ai/components/AiProviderTabs.tsx
import { getAiProvider } from "@nandobfer/integracoes/modules/integrations/ia/ai/providers";
import { jsx } from "react/jsx-runtime";
function AiProviderTabs({ id, providers, allowed, value, onChange, extraOptions = [], emptyText, disabled }) {
  const anyConnected = allowed.some((providerId) => providers.find((item) => item.id === providerId)?.connected);
  if (emptyText && !anyConnected && extraOptions.length === 0) return /* @__PURE__ */ jsx("p", { className: "rounded-md border border-dashed p-3 text-sm text-muted-foreground", children: emptyText });
  const extra = (position) => extraOptions.filter((option) => (option.position ?? "start") === position).map((option) => ({ value: option.value, label: option.label, tooltip: option.tooltip }));
  const options = [
    ...extra("start"),
    ...allowed.map((providerId) => {
      const connected = providers.find((item) => item.id === providerId)?.connected === true;
      const name = getAiProvider(providerId).name;
      return { value: providerId, label: name, disabled: !connected, title: connected ? void 0 : `${name}: n\xE3o conectado` };
    }),
    ...extra("end")
  ];
  return /* @__PURE__ */ jsx(OptionTabs, { id, options, value: value ?? "", onChange, disabled, className: "w-full flex-wrap" });
}

export {
  AiProviderTabs
};
