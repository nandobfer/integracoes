"use client";
import {
  ApiKeysCard
} from "./chunk-OMR4AV2P.js";
import {
  CustomProviderCard
} from "./chunk-5SLRV6FQ.js";
import {
  CommandCodeUsageTab
} from "./chunk-YNT43MZ5.js";
import {
  JevUsageCard
} from "./chunk-B24H3GQI.js";
import {
  OpencodeGoUsageTab
} from "./chunk-DNZJKU7M.js";
import {
  OpencodeUsageCard
} from "./chunk-QQOYKVWF.js";
import {
  ProviderUsageCard
} from "./chunk-Q3KCE4GX.js";
import {
  PublicFieldsCard
} from "./chunk-TPWTXDQS.js";
import {
  SecretFieldsCard
} from "./chunk-WDUWFQ6U.js";
import {
  IntegrationTabs
} from "./chunk-PISXHGVZ.js";
import {
  useIntegrationTab
} from "./chunk-QJ4HLTZL.js";
import {
  DetailHeader
} from "./chunk-UEKKW36E.js";
import {
  GeneralCard
} from "./chunk-FUCX7Q3C.js";
import {
  DetailActions
} from "./chunk-VPJFDW4P.js";
import {
  AiModelsCard
} from "./chunk-QVTR5MHV.js";

// src/integrations/ia/features/ai/components/AiProviderEditorForm.tsx
import { useMemo } from "react";
import { motion } from "framer-motion";
import { BarChart3, Cpu, Settings2 } from "lucide-react";
import { isCardManagedField } from "@nandobfer/integracoes/modules/index";
import { aiProviderOfIntegration, isCustomAiProviderId } from "@nandobfer/integracoes/modules/integrations/ia/ai/providers";
import { aiAppName } from "@nandobfer/integracoes/modules/integrations/ia/config";
import { isAiApiKeyProviderId } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/api-keys";
import { isUsageProviderId, usageProviderReportsCost } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/provider-usage";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var CONFIG_TAB = { id: "configuracao", label: "Configura\xE7\xE3o", icon: Settings2 };
var MODELS_TAB = { id: "modelos", label: "Modelos", icon: Cpu };
var USAGE_TAB = { id: "consumo", label: "Consumo", icon: BarChart3 };
function AiProviderEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, providerTabs = {} }) {
  const provider = aiProviderOfIntegration(def.id);
  const extras = useMemo(() => provider && !isCustomAiProviderId(provider.id) ? providerTabs[provider.id] ?? [] : [], [provider, providerTabs]);
  const tabs = useMemo(() => {
    if (!provider) return [CONFIG_TAB];
    const before = extras.filter((tab2) => tab2.position === "beforeModels").map(({ id, label, icon }) => ({ id, label, icon }));
    const after = extras.filter((tab2) => tab2.position !== "beforeModels").map(({ id, label, icon }) => ({ id, label, icon }));
    return [CONFIG_TAB, ...before, MODELS_TAB, ...after, USAGE_TAB];
  }, [provider, extras]);
  const allowed = useMemo(() => tabs.map((tab2) => tab2.id), [tabs]);
  const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(allowed, "configuracao", dirty, onUndo);
  const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
  const secretFields = def.secretFields.filter((field) => !isCardManagedField(field) && !field.keyRing);
  const keyRingProvider = provider && isAiApiKeyProviderId(provider.id) ? provider.id : null;
  const regularFields = def.publicFields.filter((field) => !field.group);
  return /* @__PURE__ */ jsxs(
    motion.form,
    {
      initial: { opacity: 0, x: -24 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -24 },
      transition: { duration: 0.22, ease: "easeOut" },
      className: "flex min-w-0 flex-col gap-6",
      onSubmit: (event) => {
        event.preventDefault();
        if (tab === "configuracao" && dirty) void onSave();
      },
      children: [
        /* @__PURE__ */ jsx(DetailHeader, { def, data, hasAnySecret: def.secretFields.length > 0 }),
        /* @__PURE__ */ jsxs(IntegrationTabs, { tabs, active: tab, onSelect: requestTab, pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\xE7\xF5es do provedor de IA", children: [
          tab === "configuracao" && /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx(GeneralCard, { draft, setDraft }),
            provider && isCustomAiProviderId(provider.id) && /* @__PURE__ */ jsx(CustomProviderCard, { providerId: provider.id }),
            keyRingProvider && provider && /* @__PURE__ */ jsx(ApiKeysCard, { provider: keyRingProvider, providerName: provider.name }),
            secretFields.length > 0 && /* @__PURE__ */ jsx(SecretFieldsCard, { fields: secretFields, data, draft, setDraft }),
            regularFields.length > 0 && /* @__PURE__ */ jsx(PublicFieldsCard, { fields: regularFields, data, publicValues: draft.publicValues, setPublic }),
            /* @__PURE__ */ jsx(DetailActions, { dirty, pending, onUndo })
          ] }),
          tab === "modelos" && provider && /* @__PURE__ */ jsx(AiModelsCard, { provider: provider.id, dirty }),
          extras.map(({ id, component: Extra }) => tab === id ? /* @__PURE__ */ jsx(Extra, { dirty }, id) : null),
          tab === "consumo" && provider?.id === "jev" && /* @__PURE__ */ jsx(JevUsageCard, {}),
          tab === "consumo" && provider?.id === "opencode" && /* @__PURE__ */ jsx(OpencodeUsageCard, {}),
          tab === "consumo" && provider?.id === "opencode-go" && /* @__PURE__ */ jsx(OpencodeGoUsageTab, {}),
          tab === "consumo" && provider?.id === "command-code" && /* @__PURE__ */ jsx(CommandCodeUsageTab, {}),
          tab === "consumo" && provider && isUsageProviderId(provider.id) && provider.id !== "opencode-go" && provider.id !== "command-code" && /* @__PURE__ */ jsx(
            ProviderUsageCard,
            {
              provider: provider.id,
              title: `Consumo do ${provider.name}`,
              description: `Uso originado pelo ${aiAppName()}, separado por recurso (feature ou agente de IA). ${usageProviderReportsCost(provider.id) ? "O custo \xE9 o informado pelo provedor em cada resposta." : "Este provedor n\xE3o informa custo por requisi\xE7\xE3o: a tela mostra apenas tokens."} O hist\xF3rico anterior ao in\xEDcio da medi\xE7\xE3o n\xE3o \xE9 somado.`,
              firstColumnLabel: "Recurso",
              emptyTitle: `Nenhum uso do ${provider.name} neste per\xEDodo`,
              showCost: usageProviderReportsCost(provider.id),
              showCoverage: true,
              keyFilter: keyRingProvider ?? void 0
            }
          )
        ] })
      ]
    },
    "form"
  );
}

export {
  AiProviderEditorForm
};
