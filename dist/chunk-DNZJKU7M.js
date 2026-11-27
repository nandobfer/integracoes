"use client";
import {
  OpencodeGoSubscriptionCard
} from "./chunk-JHF2XTR6.js";
import {
  SubscriptionUsageTab
} from "./chunk-RTP724IJ.js";

// src/integrations/ia/features/ai/components/OpencodeGoUsageTab.tsx
import { aiAppName } from "@nandobfer/integracoes/modules/integrations/ia/config";
import { jsx } from "react/jsx-runtime";
function OpencodeGoUsageTab() {
  return /* @__PURE__ */ jsx(
    SubscriptionUsageTab,
    {
      provider: "opencode-go",
      renderSubscription: (query) => /* @__PURE__ */ jsx(OpencodeGoSubscriptionCard, { query }),
      usageTitle: `Consumo do OpenCode Go pelo ${aiAppName()}`,
      usageDescription: `Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). O custo \xE9 o informado pelo Go em cada resposta: o que saiu da cota da assinatura mais o cobrado como Extra Usage. O hist\xF3rico anterior ao in\xEDcio da medi\xE7\xE3o n\xE3o \xE9 somado.`,
      usageEmptyTitle: "Nenhum uso do OpenCode Go neste per\xEDodo"
    }
  );
}

export {
  OpencodeGoUsageTab
};
