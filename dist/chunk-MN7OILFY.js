"use client";
import {
  ApiDocsCard
} from "./chunk-7BG4IBPX.js";
import {
  CronJobsCard
} from "./chunk-AHSPWEOP.js";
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
  integrationDetailKey
} from "./chunk-G3VHPUDQ.js";
import {
  useIntegrationsContext
} from "./chunk-BKTMTSRT.js";
import {
  integrationsApi
} from "./chunk-SYDHJBPP.js";

// src/react/central/detail/CronsEditorForm.tsx
import { useMemo } from "react";
import { motion } from "framer-motion";
import { useQueries } from "@tanstack/react-query";
import { CalendarClock, Settings2 } from "lucide-react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var BASE_TABS = [
  { id: "geral", label: "Geral", icon: Settings2 },
  { id: "rotinas", label: "Rotinas", icon: CalendarClock }
];
function CronsEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, onExplore, extraTabs = [] }) {
  const tabs = useMemo(() => [...BASE_TABS, ...extraTabs.map(({ id, label, icon }) => ({ id, label, icon }))], [extraTabs]);
  const tabIds = useMemo(() => tabs.map((item) => item.id), [tabs]);
  const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(tabIds, "geral", dirty, onUndo);
  const { slots, registry } = useIntegrationsContext();
  const owners = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const declaration of registry.cronJobs()) if (declaration.capabilities?.integration) map.set(declaration.job.id, declaration.capabilities.integration);
    return map;
  }, [registry]);
  const ownerIds = useMemo(() => [...new Set(owners.values())], [owners]);
  const ownerDetails = useQueries({
    queries: ownerIds.map((id) => ({
      queryKey: integrationDetailKey(id),
      queryFn: async () => (await integrationsApi().get(`/integrations/${id}`)).data.data
    }))
  });
  const activeKey = ownerDetails.map((query) => query.data?.publicValues.active === true ? "1" : "0").join("");
  const hiddenJobIds = useMemo(() => {
    const active = new Map(ownerIds.map((id, index) => [id, activeKey[index] === "1"]));
    return new Set([...owners.entries()].filter(([, integrationId]) => !active.get(integrationId)).map(([jobId]) => jobId));
  }, [owners, ownerIds, activeKey]);
  const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
  const secretFields = def.secretFields.filter((field) => !field.group);
  const regularFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group);
  const jobsField = def.publicFields.find((field) => field.kind === "cron-jobs");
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
        if (dirty) void onSave();
      },
      children: [
        /* @__PURE__ */ jsx(DetailHeader, { def, data, hasAnySecret: def.secretFields.length > 0 }),
        slots.cronsNotice,
        /* @__PURE__ */ jsxs(IntegrationTabs, { tabs, active: tab, onSelect: requestTab, pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\xE7\xF5es da integra\xE7\xE3o Crons", children: [
          tab === "geral" && /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx(GeneralCard, { draft, setDraft }),
            regularFields.length > 0 && /* @__PURE__ */ jsx(PublicFieldsCard, { fields: regularFields, data, publicValues: draft.publicValues, setPublic }),
            secretFields.length > 0 && /* @__PURE__ */ jsx(SecretFieldsCard, { fields: secretFields, data, draft, setDraft }),
            /* @__PURE__ */ jsx(ApiDocsCard, { data, draft, setDraft, dirty, onExplore: onExplore ?? (() => void 0) }),
            /* @__PURE__ */ jsx(DetailActions, { dirty, pending, onUndo })
          ] }),
          tab === "rotinas" && /* @__PURE__ */ jsxs(Fragment, { children: [
            jobsField && /* @__PURE__ */ jsx(
              CronJobsCard,
              {
                field: jobsField,
                data,
                publicValues: draft.publicValues,
                setPublic,
                canRun: true,
                hiddenJobIds
              }
            ),
            /* @__PURE__ */ jsx(DetailActions, { dirty, pending, onUndo })
          ] }),
          extraTabs.map(({ id, component: Tab }) => tab === id ? /* @__PURE__ */ jsx(Tab, {}, id) : null)
        ] })
      ]
    },
    "form"
  );
}

export {
  CronsEditorForm
};
