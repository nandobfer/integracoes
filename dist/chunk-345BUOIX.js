"use client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DetailActions,
  DetailHeader,
  GeneralCard,
  Input,
  IntegrationTabs,
  Label,
  MIN_INTERVAL_SECONDS,
  OptionTabs,
  Popover,
  PopoverContent,
  PopoverTrigger,
  PublicFieldsCard,
  SCHEDULE_TYPE_LABELS,
  SecretFieldsCard,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  WEEKDAY_SHORT_LABELS,
  cardMotion,
  cn,
  describeSchedule,
  formatLogTimestamp,
  integrationDetailKey,
  integrationErrorMessage,
  integrationsApi,
  isSecondsSchedule,
  useIntegrationTab,
  useIntegrationsContext,
  useIntegrationsRegistry,
  useRunCronJob,
  validateSchedule
} from "./chunk-CRBQ7IY3.js";
import {
  SWAGGER_URL_DESCRIPTION
} from "./chunk-YPY36ZQM.js";

// src/react/central/CronJobExtraFields.tsx
import { useState } from "react";

// src/core/crons.ts
var DEFAULT_SESSION_RETENTION_DAYS = 30;
var SESSION_RETENTION_DAYS_MIN = 1;
var SESSION_RETENTION_DAYS_MAX = 3650;
function jobRetentionDays(job) {
  const days = job.retentionDays;
  return typeof days === "number" && Number.isInteger(days) && days >= SESSION_RETENTION_DAYS_MIN && days <= SESSION_RETENTION_DAYS_MAX ? days : DEFAULT_SESSION_RETENTION_DAYS;
}
var CRON_JOB_SCOPE_OPTIONS = [
  { value: "pending", label: "S\xF3 pendentes" },
  { value: "all", label: "Todas" }
];
var DEFAULT_SCOPE_HELP = "\u201CS\xF3 pendentes\u201D processa apenas o que falta ou est\xE1 desatualizado; \u201CTodas\u201D reprocessa todo o escopo.";
var DEFAULT_RETENTION_HELP = "Remove o que est\xE1 sem intera\xE7\xE3o h\xE1 esse n\xFAmero de dias.";
function capabilityHelp(capability, fallback) {
  return typeof capability === "object" ? capability.help : fallback;
}

// src/react/central/CronJobExtraFields.tsx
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

// src/react/central/ScheduleEditor.tsx
import { AnimatePresence, motion } from "framer-motion";

// src/react/ui/time-picker.tsx
import { useState as useState2 } from "react";
import { Clock } from "lucide-react";

// src/react/ui/time-slot-list.tsx
import { useEffect, useMemo, useRef } from "react";
import { jsx as jsx2 } from "react/jsx-runtime";
var timeToMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};
var minutesToTime = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
function buildTimeSlots(min = "00:00", max = "23:30", step = 30) {
  const slots = [];
  for (let minute = timeToMinutes(min); minute <= timeToMinutes(max); minute += step) slots.push(minutesToTime(minute));
  return slots;
}
function TimeSlotList({ value, onChange, min, max, step = 30, isDisabled, disabled = false, className, ...aria }) {
  const slots = useMemo(() => buildTimeSlots(min, max, step), [min, max, step]);
  const refs = useRef([]);
  const selectedIndex = slots.indexOf(value);
  const enabled = slots.map((slot, index) => ({ slot, index })).filter(({ slot }) => !disabled && !isDisabled?.(slot));
  useEffect(() => {
    refs.current[selectedIndex]?.scrollIntoView?.({ block: "nearest" });
  }, []);
  const select = (index) => {
    const slot = slots[index];
    if (!slot || disabled || isDisabled?.(slot)) return;
    onChange(slot);
    refs.current[index]?.focus();
  };
  const onKeyDown = (event, index) => {
    if (enabled.length === 0) return;
    const position = enabled.findIndex((item) => item.index === index);
    let target;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") target = enabled[Math.min(position + 1, enabled.length - 1)]?.index;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") target = enabled[Math.max(position - 1, 0)]?.index;
    else if (event.key === "Home") target = enabled[0]?.index;
    else if (event.key === "End") target = enabled[enabled.length - 1]?.index;
    if (target === void 0) return;
    event.preventDefault();
    select(target);
  };
  const focusIndex = selectedIndex >= 0 ? selectedIndex : enabled[0]?.index ?? 0;
  return /* @__PURE__ */ jsx2(
    "div",
    {
      role: "listbox",
      "aria-label": aria["aria-label"],
      "aria-labelledby": aria["aria-labelledby"],
      "aria-disabled": disabled || void 0,
      className: cn("flex max-h-64 flex-col gap-1 overflow-y-auto rounded-md border bg-background p-1", disabled && "opacity-60", className),
      children: slots.map((slot, index) => {
        const active = slot === value;
        const off = disabled || isDisabled?.(slot) === true;
        return /* @__PURE__ */ jsx2(
          "button",
          {
            ref: (node) => {
              refs.current[index] = node;
            },
            type: "button",
            role: "option",
            "aria-selected": active,
            disabled: off,
            tabIndex: index === focusIndex ? 0 : -1,
            onClick: () => select(index),
            onKeyDown: (event) => onKeyDown(event, index),
            className: cn(
              "shrink-0 rounded-md px-3 py-1.5 text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "disabled:cursor-not-allowed disabled:opacity-40",
              active ? "bg-primary font-semibold text-primary-foreground shadow-sm" : "text-foreground hover:bg-accent hover:text-accent-foreground"
            ),
            children: slot
          },
          slot
        );
      })
    }
  );
}

// src/react/ui/time-picker.tsx
import { jsx as jsx3, jsxs as jsxs2 } from "react/jsx-runtime";
function TimePicker({ id, value, onChange, placeholder = "Selecionar hor\xE1rio", disabled, className, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, ...list }) {
  const [open, setOpen] = useState2(false);
  return /* @__PURE__ */ jsxs2(Popover, { open, onOpenChange: setOpen, children: [
    /* @__PURE__ */ jsx3(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ jsxs2(
      Button,
      {
        id,
        type: "button",
        variant: "outline",
        disabled,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledby,
        className: cn("h-10 w-full justify-start px-3 text-left font-normal tabular-nums", !value && "text-muted-foreground", className),
        children: [
          /* @__PURE__ */ jsx3(Clock, { className: "mr-2 h-4 w-4 shrink-0" }),
          /* @__PURE__ */ jsx3("span", { className: "truncate", children: value || placeholder })
        ]
      }
    ) }),
    /* @__PURE__ */ jsx3(PopoverContent, { className: "w-36 p-1", align: "start", children: /* @__PURE__ */ jsx3(
      TimeSlotList,
      {
        ...list,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledby,
        value,
        className: "border-0",
        onChange: (next) => {
          onChange(next);
          setOpen(false);
        }
      }
    ) })
  ] });
}

// src/react/central/ScheduleEditor.tsx
import { Fragment as Fragment2, jsx as jsx4, jsxs as jsxs3 } from "react/jsx-runtime";
function intervalUnitOf(value) {
  if (isSecondsSchedule(value)) return "seconds";
  return value.type === "interval" && value.minutes % 60 === 0 ? "hours" : "minutes";
}
function intervalAmount(value, unit) {
  if (value.type !== "interval") return 1;
  if (isSecondsSchedule(value)) return value.seconds;
  return unit === "hours" ? value.minutes / 60 : value.minutes;
}
function buildInterval(amount, unit) {
  const n = Math.max(1, Math.round(amount));
  if (unit === "seconds") return { type: "interval", seconds: Math.max(MIN_INTERVAL_SECONDS, n) };
  return { type: "interval", minutes: unit === "hours" ? n * 60 : n };
}
function switchScheduleType(current, type) {
  const time = "time" in current ? current.time : "08:00";
  switch (type) {
    case "interval":
      return current.type === "interval" ? current : { type, minutes: 60 };
    case "daily":
      return { type, time };
    case "weekly":
      return { type, days: current.type === "weekly" ? current.days : [1, 2, 3, 4, 5], time };
    case "monthly":
      return { type, day: current.type === "monthly" ? current.day : 1, time };
  }
}
var CONTROL = "w-full min-w-0 sm:flex-1";
var CONNECTOR = "shrink-0 text-sm text-muted-foreground";
var fieldMotion = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.2, ease: "easeOut" }
};
function ScheduleEditor({ value, onChange, disabled, validate, allowSeconds = false }) {
  const error = validateSchedule(value) ?? validate?.(value) ?? null;
  const intervalUnit = intervalUnitOf(value);
  return /* @__PURE__ */ jsxs3("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsxs3("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center", "data-testid": "schedule-row", children: [
      /* @__PURE__ */ jsxs3(Select, { value: value.type, onValueChange: (type) => onChange(switchScheduleType(value, type)), disabled, children: [
        /* @__PURE__ */ jsx4(SelectTrigger, { className: CONTROL, "aria-label": "Frequ\xEAncia", children: /* @__PURE__ */ jsx4(SelectValue, {}) }),
        /* @__PURE__ */ jsx4(SelectContent, { children: Object.keys(SCHEDULE_TYPE_LABELS).map((type) => /* @__PURE__ */ jsx4(SelectItem, { value: type, children: SCHEDULE_TYPE_LABELS[type] }, type)) })
      ] }),
      value.type === "interval" && /* @__PURE__ */ jsxs3(Fragment2, { children: [
        /* @__PURE__ */ jsx4(
          Input,
          {
            type: "number",
            min: intervalUnit === "seconds" ? MIN_INTERVAL_SECONDS : 1,
            className: CONTROL,
            "aria-label": "Intervalo",
            value: intervalAmount(value, intervalUnit),
            onChange: (event) => onChange(buildInterval(Math.floor(Number(event.target.value) || 1), intervalUnit)),
            disabled
          }
        ),
        /* @__PURE__ */ jsxs3(
          Select,
          {
            value: intervalUnit,
            onValueChange: (unit) => onChange(buildInterval(intervalAmount(value, intervalUnit), unit)),
            disabled,
            children: [
              /* @__PURE__ */ jsx4(SelectTrigger, { className: CONTROL, "aria-label": "Unidade", children: /* @__PURE__ */ jsx4(SelectValue, {}) }),
              /* @__PURE__ */ jsxs3(SelectContent, { children: [
                (allowSeconds || intervalUnit === "seconds") && /* @__PURE__ */ jsx4(SelectItem, { value: "seconds", children: "segundos" }),
                /* @__PURE__ */ jsx4(SelectItem, { value: "minutes", children: "minutos" }),
                /* @__PURE__ */ jsx4(SelectItem, { value: "hours", children: "horas" })
              ] })
            ]
          }
        )
      ] }),
      value.type === "monthly" && /* @__PURE__ */ jsxs3(Fragment2, { children: [
        /* @__PURE__ */ jsx4("span", { className: CONNECTOR, children: "no dia" }),
        /* @__PURE__ */ jsx4(
          Input,
          {
            type: "number",
            min: 1,
            max: 31,
            className: CONTROL,
            "aria-label": "Dia do m\xEAs",
            value: value.day,
            onChange: (event) => onChange({ ...value, day: Math.min(31, Math.max(1, Math.floor(Number(event.target.value) || 1))) }),
            disabled
          }
        )
      ] }),
      "time" in value && /* @__PURE__ */ jsxs3(Fragment2, { children: [
        /* @__PURE__ */ jsx4("span", { className: CONNECTOR, children: "\xE0s" }),
        /* @__PURE__ */ jsx4(
          TimePicker,
          {
            className: CONTROL,
            "aria-label": "Hor\xE1rio",
            value: value.time,
            onChange: (time) => onChange({ ...value, time }),
            disabled
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsx4(AnimatePresence, { initial: false, children: value.type === "weekly" && /* @__PURE__ */ jsx4(motion.div, { ...fieldMotion, className: "overflow-hidden", children: /* @__PURE__ */ jsx4("div", { className: "flex flex-wrap gap-1.5", role: "group", "aria-label": "Dias da semana", children: WEEKDAY_SHORT_LABELS.map((label, day) => {
      const active = value.days.includes(day);
      return /* @__PURE__ */ jsx4(
        motion.button,
        {
          type: "button",
          whileTap: { scale: 0.92 },
          "aria-pressed": active,
          disabled,
          onClick: () => onChange({
            ...value,
            days: active ? value.days.filter((d) => d !== day) : [...value.days, day].sort((a, b) => a - b)
          }),
          className: cn(
            "h-8 min-w-11 rounded-full border px-3 text-xs font-medium transition-colors",
            active ? "border-primary bg-primary text-white" : "bg-background hover:bg-muted"
          ),
          children: label
        },
        label
      );
    }) }) }) }),
    /* @__PURE__ */ jsx4(AnimatePresence, { mode: "wait", initial: false, children: /* @__PURE__ */ jsx4(
      motion.p,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.15 },
        className: cn("text-xs", error ? "text-destructive" : "text-muted-foreground"),
        children: error ?? `${describeSchedule(value)} (hor\xE1rio de Bras\xEDlia)`
      },
      error ?? describeSchedule(value)
    ) })
  ] });
}

// src/react/central/CronJobsEditor.tsx
import { useMemo as useMemo2, useState as useState3 } from "react";
import { AnimatePresence as AnimatePresence2, motion as motion2 } from "framer-motion";
import Fuse from "fuse.js";
import { AlertCircle, CheckCircle2, ChevronDown, Clock as Clock2, Cog, Globe, Loader2 as Loader22, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

// src/react/ui/run-now-button.tsx
import { Loader2, Play } from "lucide-react";
import { jsx as jsx5, jsxs as jsxs4 } from "react/jsx-runtime";
function RunNowButton({
  label,
  blockReason,
  pending,
  onClick,
  text = "Executar agora",
  icon: Icon = Play,
  className
}) {
  const button = /* @__PURE__ */ jsxs4(Button, { type: "button", variant: "outline", size: "sm", className: cn("h-8 bg-transparent", className), onClick, disabled: pending || blockReason !== null, "aria-label": `${text}: ${label}`, children: [
    pending ? /* @__PURE__ */ jsx5(Loader2, { className: "mr-1.5 h-3.5 w-3.5 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsx5(Icon, { className: "mr-1.5 h-3.5 w-3.5", "aria-hidden": true }),
    text
  ] });
  if (!blockReason || pending) return button;
  return /* @__PURE__ */ jsx5(TooltipProvider, { children: /* @__PURE__ */ jsxs4(Tooltip, { children: [
    /* @__PURE__ */ jsx5(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx5("span", { tabIndex: 0, className: "inline-flex", "data-testid": "run-now-blocked", children: button }) }),
    /* @__PURE__ */ jsx5(TooltipContent, { children: blockReason })
  ] }) });
}
function RunNowDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Executar agora",
  onConfirm,
  extraAction,
  children
}) {
  return /* @__PURE__ */ jsx5(AlertDialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs4(AlertDialogContent, { children: [
    /* @__PURE__ */ jsxs4(AlertDialogHeader, { children: [
      /* @__PURE__ */ jsx5(AlertDialogTitle, { children: title }),
      /* @__PURE__ */ jsx5(AlertDialogDescription, { children: description })
    ] }),
    children,
    /* @__PURE__ */ jsxs4(AlertDialogFooter, { children: [
      /* @__PURE__ */ jsx5(AlertDialogCancel, { children: "Cancelar" }),
      extraAction ? /* @__PURE__ */ jsx5(AlertDialogAction, { onClick: extraAction.onClick, children: extraAction.label }) : /* @__PURE__ */ jsx5(AlertDialogAction, { onClick: onConfirm, children: confirmLabel })
    ] })
  ] }) });
}

// src/react/central/CronJobsEditor.tsx
import { Fragment as Fragment3, jsx as jsx6, jsxs as jsxs5 } from "react/jsx-runtime";
function runNowBlockReason(job, savedJobs, canRun, running) {
  if (!canRun) return "Sem permiss\xE3o para executar rotinas";
  if (running) return "A rotina j\xE1 est\xE1 em execu\xE7\xE3o";
  const saved = savedJobs.find((candidate) => candidate.id === job.id);
  if (!saved || JSON.stringify(saved) !== JSON.stringify(job)) return "Salve as altera\xE7\xF5es antes de executar";
  return null;
}
function slugify(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}
function formatDate(iso) {
  return iso ? formatLogTimestamp(iso).slice(0, 16) : "\u2014";
}
function JobStatus({ state, enabled, manualRunning }) {
  if (state?.running || manualRunning) {
    return /* @__PURE__ */ jsxs5("span", { className: "flex items-center gap-1 text-xs text-sky-600", children: [
      /* @__PURE__ */ jsx6(Loader22, { className: "h-3.5 w-3.5 animate-spin" }),
      " Executando"
    ] });
  }
  if (!enabled) {
    return /* @__PURE__ */ jsxs5("span", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", children: [
      "Desativada",
      state?.lastRunAt && /* @__PURE__ */ jsx6(LastRun, { state })
    ] });
  }
  return /* @__PURE__ */ jsxs5("span", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", children: [
    /* @__PURE__ */ jsxs5("span", { className: "flex items-center gap-1", children: [
      /* @__PURE__ */ jsx6(Clock2, { className: "h-3.5 w-3.5" }),
      " Pr\xF3xima: ",
      formatDate(state?.nextRunAt)
    ] }),
    state?.lastRunAt && /* @__PURE__ */ jsx6(LastRun, { state })
  ] });
}
function LastRun({ state }) {
  return /* @__PURE__ */ jsxs5(
    "span",
    {
      className: cn("flex items-center gap-1", state.lastStatus === "error" ? "text-destructive" : "text-emerald-600"),
      title: state.lastError ?? void 0,
      children: [
        state.lastStatus === "error" ? /* @__PURE__ */ jsx6(AlertCircle, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ jsx6(CheckCircle2, { className: "h-3.5 w-3.5" }),
        "\xDAltima: ",
        formatDate(state.lastRunAt),
        state.lastDurationMs != null && ` \xB7 ${state.lastDurationMs} ms`
      ]
    }
  );
}
function CronJobsEditor({ value, onChange, states = [], disabled, savedJobs = [], canRun = false, hiddenJobIds }) {
  const stateById = new Map(states.map((state) => [state.jobId, state]));
  const runJob = useRunCronJob();
  const [confirmJob, setConfirmJob] = useState3(null);
  const [runningJobId, setRunningJobId] = useState3(null);
  const [expanded, setExpanded] = useState3(() => /* @__PURE__ */ new Set());
  const [term, setTerm] = useState3("");
  const shown = useMemo2(() => hiddenJobIds?.size ? value.filter((job) => !hiddenJobIds.has(job.id)) : value, [hiddenJobIds, value]);
  const fuse = useMemo2(() => new Fuse(shown, { keys: ["label", "id", "path"], threshold: 0.35, ignoreLocation: true }), [shown]);
  const visible = term.trim() ? fuse.search(term.trim()).map((result) => result.item) : shown;
  const executeNow = async (job) => {
    setConfirmJob(null);
    setRunningJobId(job.id);
    try {
      const result = await runJob.mutateAsync(job.id);
      if (result.ok) toast.success(`"${job.label}" executada (${result.message}, ${result.durationMs} ms)`);
      else toast.error(`"${job.label}" falhou: ${result.message}`);
    } catch (error) {
      toast.error(integrationErrorMessage(error, `N\xE3o foi poss\xEDvel executar "${job.label}"`));
    } finally {
      setRunningJobId(null);
    }
  };
  const updateJob = (job, patch) => onChange(value.map((candidate) => candidate === job ? { ...candidate, ...patch } : candidate));
  const removeJob = (job) => onChange(value.filter((candidate) => candidate !== job));
  const toggleExpanded = (id) => setExpanded((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const addJob = () => {
    let id = "nova-rotina";
    for (let n = 2; value.some((job) => job.id === id); n++) id = `nova-rotina-${n}`;
    setExpanded((prev) => new Set(prev).add(id));
    onChange([
      ...value,
      { id, label: "Nova rotina", kind: "http", path: "/api/routines/run", schedule: { type: "daily", time: "00:00" }, enabled: false }
    ]);
  };
  return /* @__PURE__ */ jsxs5("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsxs5("div", { className: "relative", children: [
      /* @__PURE__ */ jsx6(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground", "aria-hidden": true }),
      /* @__PURE__ */ jsx6(Input, { value: term, onChange: (event) => setTerm(event.target.value), placeholder: "Buscar rotina", "aria-label": "Buscar rotina", className: "pl-9" })
    ] }),
    visible.length === 0 ? /* @__PURE__ */ jsx6("p", { className: "rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground", children: "Nenhuma rotina encontrada" }) : /* @__PURE__ */ jsx6(AnimatePresence2, { initial: false, children: visible.map((job) => {
      const isOpen = expanded.has(job.id);
      const isNew = !stateById.has(job.id) && job.id.startsWith("nova-rotina");
      return /* @__PURE__ */ jsxs5(
        motion2.div,
        {
          layout: true,
          initial: { opacity: 0, y: -8, scale: 0.98 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, height: 0, marginTop: 0, scale: 0.98 },
          transition: { duration: 0.22 },
          className: cn("rounded-lg border p-4 transition-opacity", !job.enabled && "opacity-70"),
          children: [
            /* @__PURE__ */ jsxs5("div", { className: "flex items-center gap-2", children: [
              job.kind === "http" ? /* @__PURE__ */ jsx6(Globe, { className: "h-4 w-4 shrink-0 text-sky-600", "aria-hidden": true }) : /* @__PURE__ */ jsx6(Cog, { className: "h-4 w-4 shrink-0 text-violet-600", "aria-hidden": true }),
              /* @__PURE__ */ jsxs5(
                "button",
                {
                  type: "button",
                  onClick: () => toggleExpanded(job.id),
                  "aria-expanded": isOpen,
                  className: "flex min-w-0 flex-1 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
                  children: [
                    /* @__PURE__ */ jsx6("span", { className: "truncate font-medium", children: job.label }),
                    /* @__PURE__ */ jsx6(ChevronDown, { className: cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180"), "aria-hidden": true })
                  ]
                }
              ),
              /* @__PURE__ */ jsx6(
                RunNowButton,
                {
                  label: job.label,
                  pending: runningJobId === job.id,
                  blockReason: runNowBlockReason(job, savedJobs, canRun, Boolean(stateById.get(job.id)?.running)),
                  onClick: () => setConfirmJob(job)
                }
              ),
              /* @__PURE__ */ jsx6(
                Switch,
                {
                  checked: job.enabled,
                  onCheckedChange: (enabled) => updateJob(job, { enabled }),
                  disabled,
                  "aria-label": `Ativar ${job.label}`
                }
              )
            ] }),
            /* @__PURE__ */ jsx6("div", { className: "mt-2 pl-6", children: /* @__PURE__ */ jsx6(JobStatus, { state: stateById.get(job.id), enabled: job.enabled, manualRunning: runningJobId === job.id }) }),
            /* @__PURE__ */ jsx6(AnimatePresence2, { initial: false, children: isOpen && /* @__PURE__ */ jsx6(
              motion2.div,
              {
                initial: { opacity: 0, height: 0 },
                animate: { opacity: 1, height: "auto" },
                exit: { opacity: 0, height: 0 },
                transition: { duration: 0.2, ease: "easeOut" },
                className: "overflow-hidden",
                children: /* @__PURE__ */ jsxs5("div", { className: "space-y-4 pt-4", children: [
                  job.kind === "http" && /* @__PURE__ */ jsxs5("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsx6(Label, { htmlFor: `cron-name-${job.id}`, className: "text-xs", children: "Nome" }),
                    /* @__PURE__ */ jsx6(
                      Input,
                      {
                        id: `cron-name-${job.id}`,
                        "aria-label": "Nome da rotina",
                        value: job.label,
                        onChange: (event) => {
                          const label = event.target.value;
                          if (isNew) {
                            const nextId = slugify(label) || job.id;
                            setExpanded((prev) => {
                              const next = new Set(prev);
                              next.delete(job.id);
                              next.add(nextId);
                              return next;
                            });
                            updateJob(job, { label, id: nextId });
                          } else {
                            updateJob(job, { label });
                          }
                        },
                        disabled,
                        className: "font-medium"
                      }
                    )
                  ] }),
                  job.kind === "http" && /* @__PURE__ */ jsxs5("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsx6(Label, { htmlFor: `cron-path-${job.id}`, className: "text-xs", children: "Caminho" }),
                    /* @__PURE__ */ jsx6(
                      Input,
                      {
                        id: `cron-path-${job.id}`,
                        value: job.path ?? "",
                        onChange: (event) => updateJob(job, { path: event.target.value }),
                        placeholder: "/api/routines/...",
                        className: "font-mono text-xs",
                        disabled
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsx6(ScheduleEditor, { value: job.schedule, onChange: (schedule) => updateJob(job, { schedule }), disabled, allowSeconds: true }),
                  /* @__PURE__ */ jsx6(CronJobExtraFields, { job, onChange: (patch) => updateJob(job, patch), disabled }),
                  job.kind === "http" && /* @__PURE__ */ jsx6("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxs5(
                    Button,
                    {
                      type: "button",
                      variant: "ghost",
                      size: "sm",
                      className: "gap-1.5 text-destructive hover:text-destructive",
                      onClick: () => removeJob(job),
                      disabled,
                      "aria-label": `Remover ${job.label}`,
                      children: [
                        /* @__PURE__ */ jsx6(Trash2, { className: "h-4 w-4" }),
                        " Remover rotina"
                      ]
                    }
                  ) })
                ] })
              }
            ) })
          ]
        },
        job.id
      );
    }) }),
    /* @__PURE__ */ jsxs5(Button, { type: "button", variant: "outline", size: "sm", onClick: addJob, disabled, children: [
      /* @__PURE__ */ jsx6(Plus, { className: "mr-1.5 h-4 w-4" }),
      " Adicionar rotina"
    ] }),
    /* @__PURE__ */ jsx6(
      RunNowDialog,
      {
        open: confirmJob !== null,
        onOpenChange: (open) => !open && setConfirmJob(null),
        title: /* @__PURE__ */ jsxs5(Fragment3, { children: [
          "Executar \u201C",
          confirmJob?.label,
          "\u201D agora?"
        ] }),
        description: "A rotina salva ser\xE1 executada imediatamente, com os mesmos efeitos da execu\xE7\xE3o agendada. A pr\xF3xima execu\xE7\xE3o agendada n\xE3o muda.",
        onConfirm: () => confirmJob && void executeNow(confirmJob)
      }
    )
  ] });
}

// src/react/central/SwaggerDocsField.tsx
import { BookOpen, Compass, Lock } from "lucide-react";
import { jsx as jsx7, jsxs as jsxs6 } from "react/jsx-runtime";
var MANAGED_SWAGGER_DESCRIPTION = "Gerada e servida pelo pr\xF3prio app a partir do c\xF3digo; n\xE3o pode ser alterada. Entregue a terceiros a p\xE1gina /api/docs.";
function exploreBlockedReason({
  savedUrl,
  dirty,
  canExplore
}) {
  if (!canExplore) return "Sem permiss\xE3o para explorar a API desta integra\xE7\xE3o";
  if (!savedUrl) return "Cadastre e salve a URL da documenta\xE7\xE3o para explorar";
  if (dirty) return "Salve ou desfa\xE7a as altera\xE7\xF5es para explorar";
  return null;
}
function SwaggerDocsField({ value, onChange, savedUrl, dirty, canExplore, disabled, managed, onExplore }) {
  const blocked = exploreBlockedReason({ savedUrl, dirty, canExplore });
  const button = /* @__PURE__ */ jsxs6(Button, { type: "button", variant: "outline", onClick: onExplore, disabled: blocked !== null, className: "shrink-0", children: [
    /* @__PURE__ */ jsx7(Compass, { className: "mr-2 h-4 w-4" }),
    " Explorar"
  ] });
  return /* @__PURE__ */ jsxs6("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsxs6(Label, { htmlFor: "field-swagger-url", className: "flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsx7(BookOpen, { className: "h-3.5 w-3.5 text-primary" }),
      " Documenta\xE7\xE3o Swagger (OpenAPI)",
      managed && /* @__PURE__ */ jsx7(Lock, { className: "h-3 w-3 text-muted-foreground", "aria-label": "Gerenciada pelo app" })
    ] }),
    /* @__PURE__ */ jsxs6("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ jsx7(
        Input,
        {
          id: "field-swagger-url",
          value,
          onChange: (event) => onChange(event.target.value),
          placeholder: "https://servico.exemplo.com/openapi.json",
          disabled,
          readOnly: managed,
          className: cn("font-mono text-xs", managed && "bg-muted text-muted-foreground")
        }
      ),
      blocked ? /* @__PURE__ */ jsx7(TooltipProvider, { children: /* @__PURE__ */ jsxs6(Tooltip, { children: [
        /* @__PURE__ */ jsx7(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx7("span", { tabIndex: 0, children: button }) }),
        /* @__PURE__ */ jsx7(TooltipContent, { children: blocked })
      ] }) }) : button
    ] }),
    /* @__PURE__ */ jsx7("p", { className: "text-xs text-muted-foreground", children: managed ? MANAGED_SWAGGER_DESCRIPTION : SWAGGER_URL_DESCRIPTION })
  ] });
}

// src/react/central/detail/ApiDocsCard.tsx
import { motion as motion3 } from "framer-motion";
import { jsx as jsx8, jsxs as jsxs7 } from "react/jsx-runtime";
function ApiDocsCard({ data, draft, setDraft, dirty, readOnly, onExplore }) {
  return /* @__PURE__ */ jsx8(motion3.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.03 }, children: /* @__PURE__ */ jsxs7(Card, { children: [
    /* @__PURE__ */ jsxs7(CardHeader, { children: [
      /* @__PURE__ */ jsx8(CardTitle, { className: "text-base", children: "Documenta\xE7\xE3o da API" }),
      /* @__PURE__ */ jsx8(CardDescription, { children: data.explorerAuth ? `O explorador autentica as chamadas no servidor: ${data.explorerAuth}.` : "Sem autentica\xE7\xE3o autom\xE1tica: o explorador chama a API sem credenciais." })
    ] }),
    /* @__PURE__ */ jsx8(CardContent, { children: /* @__PURE__ */ jsx8(
      SwaggerDocsField,
      {
        value: draft.swaggerUrl,
        onChange: (swaggerUrl) => setDraft((prev) => ({ ...prev, swaggerUrl })),
        savedUrl: data.swaggerUrl,
        dirty,
        canExplore: true,
        disabled: readOnly,
        managed: data.swaggerUrlManaged === true,
        onExplore
      }
    ) })
  ] }) });
}

// src/react/central/detail/CronJobsCard.tsx
import { motion as motion4 } from "framer-motion";
import { jsx as jsx9, jsxs as jsxs8 } from "react/jsx-runtime";
function CronJobsCard({ field, data, publicValues, setPublic, readOnly, canRun, hiddenJobIds }) {
  return /* @__PURE__ */ jsx9(motion4.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.15 }, children: /* @__PURE__ */ jsxs8(Card, { children: [
    /* @__PURE__ */ jsxs8(CardHeader, { children: [
      /* @__PURE__ */ jsx9(CardTitle, { className: "text-base", children: field.label }),
      /* @__PURE__ */ jsx9(CardDescription, { children: "Executadas por uma \xFAnica inst\xE2ncia do servidor por vez. Hor\xE1rios de Bras\xEDlia." })
    ] }),
    /* @__PURE__ */ jsx9(CardContent, { children: /* @__PURE__ */ jsx9(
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

// src/react/central/detail/CronsEditorForm.tsx
import { useMemo as useMemo3 } from "react";
import { motion as motion5 } from "framer-motion";
import { useQueries } from "@tanstack/react-query";
import { CalendarClock, Settings2 } from "lucide-react";
import { Fragment as Fragment4, jsx as jsx10, jsxs as jsxs9 } from "react/jsx-runtime";
var BASE_TABS = [
  { id: "geral", label: "Geral", icon: Settings2 },
  { id: "rotinas", label: "Rotinas", icon: CalendarClock }
];
function CronsEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, onExplore, extraTabs = [] }) {
  const tabs = useMemo3(() => [...BASE_TABS, ...extraTabs.map(({ id, label, icon }) => ({ id, label, icon }))], [extraTabs]);
  const tabIds = useMemo3(() => tabs.map((item) => item.id), [tabs]);
  const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(tabIds, "geral", dirty, onUndo);
  const { slots, registry } = useIntegrationsContext();
  const owners = useMemo3(() => {
    const map = /* @__PURE__ */ new Map();
    for (const declaration of registry.cronJobs()) if (declaration.capabilities?.integration) map.set(declaration.job.id, declaration.capabilities.integration);
    return map;
  }, [registry]);
  const ownerIds = useMemo3(() => [...new Set(owners.values())], [owners]);
  const ownerDetails = useQueries({
    queries: ownerIds.map((id) => ({
      queryKey: integrationDetailKey(id),
      queryFn: async () => (await integrationsApi().get(`/integrations/${id}`)).data.data
    }))
  });
  const activeKey = ownerDetails.map((query) => query.data?.publicValues.active === true ? "1" : "0").join("");
  const hiddenJobIds = useMemo3(() => {
    const active = new Map(ownerIds.map((id, index) => [id, activeKey[index] === "1"]));
    return new Set([...owners.entries()].filter(([, integrationId]) => !active.get(integrationId)).map(([jobId]) => jobId));
  }, [owners, ownerIds, activeKey]);
  const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
  const secretFields = def.secretFields.filter((field) => !field.group);
  const regularFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group);
  const jobsField = def.publicFields.find((field) => field.kind === "cron-jobs");
  return /* @__PURE__ */ jsxs9(
    motion5.form,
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
        /* @__PURE__ */ jsx10(DetailHeader, { def, data, hasAnySecret: def.secretFields.length > 0 }),
        slots.cronsNotice,
        /* @__PURE__ */ jsxs9(IntegrationTabs, { tabs, active: tab, onSelect: requestTab, pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\xE7\xF5es da integra\xE7\xE3o Crons", children: [
          tab === "geral" && /* @__PURE__ */ jsxs9(Fragment4, { children: [
            /* @__PURE__ */ jsx10(GeneralCard, { draft, setDraft }),
            regularFields.length > 0 && /* @__PURE__ */ jsx10(PublicFieldsCard, { fields: regularFields, data, publicValues: draft.publicValues, setPublic }),
            secretFields.length > 0 && /* @__PURE__ */ jsx10(SecretFieldsCard, { fields: secretFields, data, draft, setDraft }),
            /* @__PURE__ */ jsx10(ApiDocsCard, { data, draft, setDraft, dirty, onExplore: onExplore ?? (() => void 0) }),
            /* @__PURE__ */ jsx10(DetailActions, { dirty, pending, onUndo })
          ] }),
          tab === "rotinas" && /* @__PURE__ */ jsxs9(Fragment4, { children: [
            jobsField && /* @__PURE__ */ jsx10(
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
            /* @__PURE__ */ jsx10(DetailActions, { dirty, pending, onUndo })
          ] }),
          extraTabs.map(({ id, component: Tab }) => tab === id ? /* @__PURE__ */ jsx10(Tab, {}, id) : null)
        ] })
      ]
    },
    "form"
  );
}

export {
  SESSION_RETENTION_DAYS_MIN,
  SESSION_RETENTION_DAYS_MAX,
  CronJobExtraFields,
  clampRetentionDays,
  intervalUnitOf,
  buildInterval,
  switchScheduleType,
  CONTROL,
  ScheduleEditor,
  runNowBlockReason,
  CronJobsEditor,
  MANAGED_SWAGGER_DESCRIPTION,
  exploreBlockedReason,
  SwaggerDocsField,
  ApiDocsCard,
  CronJobsCard,
  CronsEditorForm
};
