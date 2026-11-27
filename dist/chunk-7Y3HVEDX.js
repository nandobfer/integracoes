"use client";
import {
  ProviderUsageCard
} from "./chunk-HZI42GEJ.js";

// src/integrations/ia/features/ai/components/OpencodeUsageCard.tsx
import { aiAppName } from "@nandobfer/integracoes/modules/integrations/ia/config";
import { jsx } from "react/jsx-runtime";
function OpencodeUsageCard() {
  return /* @__PURE__ */ jsx(
    ProviderUsageCard,
    {
      provider: "opencode",
      title: "Consumo do OpenCode",
      description: `Uso originado pelo ${aiAppName()}, separado por origem (features de IA, refinamentos e mesas de desenvolvimento). A medi\xE7\xE3o come\xE7ou com este painel: o consumo anterior n\xE3o \xE9 somado.`,
      firstColumnLabel: "Origem",
      emptyTitle: "Nenhum uso do OpenCode neste per\xEDodo",
      showCoverage: true
    }
  );
}

export {
  OpencodeUsageCard
};
