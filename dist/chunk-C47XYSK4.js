"use client";
import {
  TimePicker
} from "./chunk-EKQMTWSF.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-Q6OH4OCE.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/ScheduleEditor.tsx
import { AnimatePresence, motion } from "framer-motion";
import {
  describeSchedule,
  isSecondsSchedule,
  MIN_INTERVAL_SECONDS,
  SCHEDULE_TYPE_LABELS,
  validateSchedule,
  WEEKDAY_SHORT_LABELS
} from "@nandobfer/integracoes/modules/core/schedule";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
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
  return /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center", "data-testid": "schedule-row", children: [
      /* @__PURE__ */ jsxs(Select, { value: value.type, onValueChange: (type) => onChange(switchScheduleType(value, type)), disabled, children: [
        /* @__PURE__ */ jsx(SelectTrigger, { className: CONTROL, "aria-label": "Frequ\xEAncia", children: /* @__PURE__ */ jsx(SelectValue, {}) }),
        /* @__PURE__ */ jsx(SelectContent, { children: Object.keys(SCHEDULE_TYPE_LABELS).map((type) => /* @__PURE__ */ jsx(SelectItem, { value: type, children: SCHEDULE_TYPE_LABELS[type] }, type)) })
      ] }),
      value.type === "interval" && /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(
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
        /* @__PURE__ */ jsxs(
          Select,
          {
            value: intervalUnit,
            onValueChange: (unit) => onChange(buildInterval(intervalAmount(value, intervalUnit), unit)),
            disabled,
            children: [
              /* @__PURE__ */ jsx(SelectTrigger, { className: CONTROL, "aria-label": "Unidade", children: /* @__PURE__ */ jsx(SelectValue, {}) }),
              /* @__PURE__ */ jsxs(SelectContent, { children: [
                (allowSeconds || intervalUnit === "seconds") && /* @__PURE__ */ jsx(SelectItem, { value: "seconds", children: "segundos" }),
                /* @__PURE__ */ jsx(SelectItem, { value: "minutes", children: "minutos" }),
                /* @__PURE__ */ jsx(SelectItem, { value: "hours", children: "horas" })
              ] })
            ]
          }
        )
      ] }),
      value.type === "monthly" && /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("span", { className: CONNECTOR, children: "no dia" }),
        /* @__PURE__ */ jsx(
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
      "time" in value && /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("span", { className: CONNECTOR, children: "\xE0s" }),
        /* @__PURE__ */ jsx(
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
    /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: value.type === "weekly" && /* @__PURE__ */ jsx(motion.div, { ...fieldMotion, className: "overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", role: "group", "aria-label": "Dias da semana", children: WEEKDAY_SHORT_LABELS.map((label, day) => {
      const active = value.days.includes(day);
      return /* @__PURE__ */ jsx(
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
    /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: /* @__PURE__ */ jsx(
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

export {
  intervalUnitOf,
  buildInterval,
  switchScheduleType,
  CONTROL,
  ScheduleEditor
};
