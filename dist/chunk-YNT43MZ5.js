"use client";
import {
  CommandCodeSubscriptionCard
} from "./chunk-UOAPQQCP.js";
import {
  SubscriptionUsageTab
} from "./chunk-RTP724IJ.js";

// src/integrations/ia/features/ai/components/CommandCodeUsageTab.tsx
import { aiAppName } from "@nandobfer/integracoes/modules/integrations/ia/config";
import { jsx } from "react/jsx-runtime";
function CommandCodeUsageTab() {
  return /* @__PURE__ */ jsx(
    SubscriptionUsageTab,
    {
      provider: "command-code",
      renderSubscription: (query) => /* @__PURE__ */ jsx(CommandCodeSubscriptionCard, { query }),
      usageTitle: `Consumo do Command Code pelo ${aiAppName()}`,
      usageDescription: `Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). O Command Code n\xE3o informa custo por requisi\xE7\xE3o: a tela mostra apenas tokens. O hist\xF3rico anterior ao in\xEDcio da medi\xE7\xE3o n\xE3o \xE9 somado.`,
      usageEmptyTitle: "Nenhum uso do Command Code neste per\xEDodo"
    }
  );
}

export {
  CommandCodeUsageTab
};
