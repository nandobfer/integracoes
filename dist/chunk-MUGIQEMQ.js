"use client";
import {
  AiProvidersTab
} from "./chunk-XZ2JVG5G.js";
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

// src/integrations/ia/features/ai/components/AiEditorForm.tsx
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BrainCircuit } from "lucide-react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var AI_PROVIDERS_TAB_ID = "provedores";
var noop = () => void 0;
function AiEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, tabs = [], aliases, useHubEffects = noop }) {
  useHubEffects();
  const [tabDirty, setTabDirty] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const tabDefs = useMemo(() => [{ id: AI_PROVIDERS_TAB_ID, label: "Provedores", icon: BrainCircuit }, ...tabs.map(({ id, label, icon }) => ({ id, label, icon }))], [tabs]);
  const tabIds = useMemo(() => tabDefs.map((item) => item.id), [tabDefs]);
  const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(
    tabIds,
    AI_PROVIDERS_TAB_ID,
    dirty || tabDirty,
    () => {
      onUndo();
      setTabDirty(false);
      setResetKey((value) => value + 1);
    },
    void 0,
    aliases
  );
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
        if (tab === AI_PROVIDERS_TAB_ID && dirty) void onSave();
      },
      children: [
        /* @__PURE__ */ jsx(DetailHeader, { def, data, hasAnySecret: false }),
        /* @__PURE__ */ jsxs(IntegrationTabs, { tabs: tabDefs, active: tab, onSelect: requestTab, pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\xE7\xF5es de Intelig\xEAncia Artificial", children: [
          tab === AI_PROVIDERS_TAB_ID && /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx(AiProvidersTab, {}),
            /* @__PURE__ */ jsx(GeneralCard, { draft, setDraft }),
            /* @__PURE__ */ jsx(DetailActions, { dirty, pending, onUndo })
          ] }),
          tabs.map(({ id, component: Tab }) => tab === id ? /* @__PURE__ */ jsx(Tab, { onDirtyChange: setTabDirty }, `${id}-${resetKey}`) : null)
        ] })
      ]
    },
    "form"
  );
}

export {
  AI_PROVIDERS_TAB_ID,
  AiEditorForm
};
