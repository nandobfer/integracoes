"use client";
import {
  CronJobsEditor
} from "./chunk-V35WF2XV.js";
import {
  cardMotion
} from "./chunk-5T6WZNXN.js";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";

// src/react/central/detail/CronJobsCard.tsx
import { motion } from "framer-motion";
import { jsx, jsxs } from "react/jsx-runtime";
function CronJobsCard({ field, data, publicValues, setPublic, readOnly, canRun, hiddenJobIds }) {
  return /* @__PURE__ */ jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.15 }, children: /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsx(CardTitle, { className: "text-base", children: field.label }),
      /* @__PURE__ */ jsx(CardDescription, { children: "Executadas por uma \xFAnica inst\xE2ncia do servidor por vez. Hor\xE1rios de Bras\xEDlia." })
    ] }),
    /* @__PURE__ */ jsx(CardContent, { children: /* @__PURE__ */ jsx(
      CronJobsEditor,
      {
        value: publicValues[field.key] || [],
        onChange: (jobs) => setPublic(field.key, jobs),
        states: data.cronStates,
        disabled: readOnly,
        savedJobs: data.publicValues[field.key] ?? [],
        canRun,
        hiddenJobIds
      }
    ) })
  ] }) });
}

export {
  CronJobsCard
};
