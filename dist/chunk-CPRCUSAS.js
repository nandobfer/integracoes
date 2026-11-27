"use client";
import {
  OptionTabs
} from "./chunk-VTIP7SLE.js";
import {
  Label
} from "./chunk-O6BIWLBV.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  useIntegrationsRegistry
} from "./chunk-BKTMTSRT.js";

// src/react/central/CronJobExtraFields.tsx
import { useState } from "react";
import {
  CRON_JOB_SCOPE_OPTIONS,
  DEFAULT_RETENTION_HELP,
  DEFAULT_SCOPE_HELP,
  SESSION_RETENTION_DAYS_MAX,
  SESSION_RETENTION_DAYS_MIN,
  capabilityHelp,
  jobRetentionDays
} from "@nandobfer/integracoes/modules/index";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function CronJobExtraFields({ job, onChange, disabled }) {
  const capabilities = useIntegrationsRegistry().cronJobCapabilities(job.id);
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    capabilities.scope && /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsx(Label, { className: "text-xs", children: "Escopo" }),
      /* @__PURE__ */ jsx(
        OptionTabs,
        {
          "aria-label": `Escopo de ${job.label}`,
          options: CRON_JOB_SCOPE_OPTIONS,
          value: job.scope ?? "pending",
          onChange: (scope) => onChange({ scope }),
          disabled
        }
      ),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: capabilityHelp(capabilities.scope, DEFAULT_SCOPE_HELP) })
    ] }),
    capabilities.retentionDays && /* @__PURE__ */ jsx(RetentionDaysField, { job, onChange, disabled, help: capabilityHelp(capabilities.retentionDays, DEFAULT_RETENTION_HELP) })
  ] });
}
function clampRetentionDays(text) {
  const n = Math.floor(Number(text) || SESSION_RETENTION_DAYS_MIN);
  return Math.min(SESSION_RETENTION_DAYS_MAX, Math.max(SESSION_RETENTION_DAYS_MIN, n));
}
function RetentionDaysField({ job, onChange, disabled, help }) {
  const saved = jobRetentionDays(job);
  const [draft, setDraft] = useState(null);
  const text = draft ?? String(saved);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsx(Label, { htmlFor: `cron-retention-${job.id}`, className: "text-xs", children: "Dias sem intera\xE7\xE3o" }),
    /* @__PURE__ */ jsx(
      Input,
      {
        id: `cron-retention-${job.id}`,
        type: "number",
        min: SESSION_RETENTION_DAYS_MIN,
        max: SESSION_RETENTION_DAYS_MAX,
        step: 1,
        className: "w-full",
        value: text,
        onChange: (event) => {
          const value = event.target.value;
          setDraft(value);
          const n = Number(value);
          if (value.trim() !== "" && Number.isInteger(n) && n >= SESSION_RETENTION_DAYS_MIN && n <= SESSION_RETENTION_DAYS_MAX) onChange({ retentionDays: n });
        },
        onBlur: () => {
          const n = clampRetentionDays(text);
          setDraft(null);
          if (n !== saved) onChange({ retentionDays: n });
        },
        disabled
      }
    ),
    /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: help })
  ] });
}

export {
  CronJobExtraFields,
  clampRetentionDays
};
