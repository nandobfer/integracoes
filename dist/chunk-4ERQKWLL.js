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
  DetailHeader
} from "./chunk-UEKKW36E.js";
import {
  GeneralCard
} from "./chunk-FUCX7Q3C.js";
import {
  DetailActions
} from "./chunk-VPJFDW4P.js";
import {
  useClientAdapter
} from "./chunk-BKTMTSRT.js";

// src/react/central/detail/EditorForm.tsx
import { motion } from "framer-motion";
import { isCardManagedField } from "@nandobfer/integracoes/modules/index";
import { jsx, jsxs } from "react/jsx-runtime";
function EditorForm(props) {
  const { def, data, draft, setDraft, dirty, pending, onSave, onUndo, onExplore } = props;
  const Cards = useClientAdapter(def)?.cards;
  const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
  const secretFields = def.secretFields.filter((field) => !isCardManagedField(field));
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
        /* @__PURE__ */ jsx(GeneralCard, { draft, setDraft }),
        /* @__PURE__ */ jsx(ApiDocsCard, { data, draft, setDraft, dirty, onExplore: onExplore ?? (() => void 0) }),
        Cards && /* @__PURE__ */ jsx(Cards, { ...props }),
        regularFields.length > 0 && /* @__PURE__ */ jsx(PublicFieldsCard, { fields: regularFields, data, publicValues: draft.publicValues, setPublic }),
        secretFields.length > 0 && /* @__PURE__ */ jsx(SecretFieldsCard, { fields: secretFields, data, draft, setDraft }),
        jobsField && /* @__PURE__ */ jsx(
          CronJobsCard,
          {
            field: jobsField,
            data,
            publicValues: draft.publicValues,
            setPublic,
            canRun: true
          }
        ),
        /* @__PURE__ */ jsx(DetailActions, { dirty, pending, onUndo })
      ]
    },
    "form"
  );
}

export {
  EditorForm
};
