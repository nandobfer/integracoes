"use client";
import {
  DateRangeCalendar,
  formatRangeLabel
} from "./chunk-KSDIVUF6.js";
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "./chunk-BN34FRRG.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/ui/preset-date-range-filter.tsx
import { format, subDays, subMonths } from "date-fns";
import { Calendar, CalendarDays, CalendarRange, Sparkles } from "lucide-react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var iso = (date) => format(date, "yyyy-MM-dd");
var lastDaysPreset = (days, label = `\xDAltimos ${days} dias`, icon = CalendarDays) => ({
  key: `last-${days}d`,
  label,
  icon,
  getRange: () => ({ startDate: iso(subDays(/* @__PURE__ */ new Date(), days)), endDate: iso(/* @__PURE__ */ new Date()) })
});
var DATE_PRESET = {
  today: { key: "today", label: "Hoje", icon: Sparkles, getRange: () => ({ startDate: iso(/* @__PURE__ */ new Date()), endDate: iso(/* @__PURE__ */ new Date()) }) },
  week: lastDaysPreset(7, "\xDAltima semana", CalendarDays),
  month: {
    key: "month",
    label: "\xDAltimo m\xEAs",
    icon: CalendarRange,
    getRange: () => ({ startDate: iso(subMonths(/* @__PURE__ */ new Date(), 1)), endDate: iso(/* @__PURE__ */ new Date()) })
  }
};
var DEFAULT_DATE_PRESETS = [DATE_PRESET.today, DATE_PRESET.week, DATE_PRESET.month];
var isPresetActive = (preset, value) => {
  const range = preset.getRange();
  return value.startDate === range.startDate && value.endDate === range.endDate;
};
function PresetDateRangeFilter({ startDate, endDate, onChange, emptyLabel = "Selecionar per\xEDodo", presets = DEFAULT_DATE_PRESETS, className }) {
  const hasValue = Boolean(startDate || endDate);
  return /* @__PURE__ */ jsxs(Popover, { children: [
    /* @__PURE__ */ jsx(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ jsxs(
      Button,
      {
        type: "button",
        variant: "outline",
        className: cn(
          "h-10 w-full justify-start truncate px-3 text-left font-normal",
          hasValue ? "border-primary/30 bg-primary/5 text-foreground" : "bg-transparent text-muted-foreground",
          className
        ),
        children: [
          /* @__PURE__ */ jsx(Calendar, { className: cn("mr-2 h-4 w-4 shrink-0", hasValue ? "text-primary" : "opacity-40"), "aria-hidden": true }),
          /* @__PURE__ */ jsx("span", { className: "truncate text-sm", children: formatRangeLabel(startDate, endDate, emptyLabel) })
        ]
      }
    ) }),
    /* @__PURE__ */ jsxs(PopoverContent, { className: "w-[340px] overflow-hidden p-0", align: "start", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-2 p-3", children: [
        /* @__PURE__ */ jsx("p", { className: "px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground", children: "Per\xEDodo personalizado" }),
        /* @__PURE__ */ jsx(DateRangeCalendar, { value: { startDate, endDate }, onChange, placeholder: "Selecionar per\xEDodo" })
      ] }),
      (presets.length > 0 || hasValue) && /* @__PURE__ */ jsx("div", { className: "mx-3 h-px bg-border" }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-2 p-3", children: [
        presets.length > 0 && /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("p", { className: "px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground", children: "Atalhos" }),
          /* @__PURE__ */ jsx("div", { className: "grid grid-cols-3 gap-2", children: presets.map((preset) => {
            const active = isPresetActive(preset, { startDate, endDate });
            const Icon = preset.icon;
            return /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                "aria-pressed": active,
                onClick: () => onChange(preset.getRange()),
                className: cn(
                  "flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs transition-all",
                  active ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20" : "border-border text-muted-foreground hover:border-primary/30 hover:bg-primary/5 hover:text-foreground"
                ),
                children: [
                  /* @__PURE__ */ jsx(Icon, { size: 15, className: active ? "opacity-90" : "opacity-50", "aria-hidden": true }),
                  /* @__PURE__ */ jsx("span", { className: cn("text-center font-medium leading-none", active && "font-semibold"), children: preset.label })
                ]
              },
              preset.key
            );
          }) })
        ] }),
        hasValue && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => onChange({ startDate: "", endDate: "" }),
            className: "w-full pt-0.5 text-center text-[10px] text-muted-foreground/50 transition-colors hover:text-destructive",
            children: "Limpar per\xEDodo"
          }
        )
      ] })
    ] })
  ] });
}

export {
  lastDaysPreset,
  DATE_PRESET,
  DEFAULT_DATE_PRESETS,
  PresetDateRangeFilter
};
