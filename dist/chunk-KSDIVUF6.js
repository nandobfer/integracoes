"use client";
import {
  Calendar
} from "./chunk-I4FTC3GH.js";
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

// src/react/ui/date-range-calendar.tsx
import * as React from "react";
import { format, isBefore, isSameDay, isValid, parse, startOfDay } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var ISO = "yyyy-MM-dd";
function parseIsoDate(value) {
  if (!value) return void 0;
  const parsed = parse(value, ISO, /* @__PURE__ */ new Date());
  return isValid(parsed) ? parsed : void 0;
}
var toIsoDate = (value) => format(value, ISO);
var display = (value) => {
  const date = parseIsoDate(value);
  return date ? format(date, "dd/MM/yyyy") : value;
};
function formatRangeLabel(startDate, endDate, placeholder) {
  if (!startDate && !endDate) return placeholder;
  if (startDate && !endDate) return `Desde ${display(startDate)}`;
  if (!startDate && endDate) return `At\xE9 ${display(endDate)}`;
  return `${display(startDate)} - ${display(endDate)}`;
}
function DateRangeCalendarImpl({ value, onChange, placeholder = "Selecionar per\xEDodo", className }) {
  const [open, setOpen] = React.useState(false);
  const [hoveredDate, setHoveredDate] = React.useState(void 0);
  const selectedFrom = parseIsoDate(value.startDate);
  const selectedTo = parseIsoDate(value.endDate);
  const selected = selectedFrom || selectedTo ? { from: selectedFrom, to: selectedTo } : void 0;
  const previewRange = (() => {
    if (!selectedFrom || selectedTo || !hoveredDate) return null;
    const start = startOfDay(selectedFrom);
    const hover = startOfDay(hoveredDate);
    if (isSameDay(hover, start)) return null;
    return isBefore(hover, start) ? { from: hover, to: start } : { from: start, to: hover };
  })();
  const hasValue = Boolean(value.startDate || value.endDate);
  const isPreviewDate = (date) => {
    if (!previewRange || !selectedFrom) return false;
    const day = startOfDay(date);
    return !isSameDay(day, selectedFrom) && !isBefore(day, previewRange.from) && !isBefore(previewRange.to, day);
  };
  const handleDayClick = (date) => {
    const clickedDate = toIsoDate(date);
    const start = value.endDate ? void 0 : parseIsoDate(value.startDate);
    setHoveredDate(void 0);
    if (!start) {
      onChange({ startDate: clickedDate, endDate: "" });
      return;
    }
    const next = isBefore(startOfDay(date), startOfDay(start)) ? { startDate: clickedDate, endDate: toIsoDate(start) } : { startDate: value.startDate, endDate: clickedDate };
    onChange(next);
    setOpen(false);
  };
  return /* @__PURE__ */ jsxs(Popover, { open, onOpenChange: setOpen, children: [
    /* @__PURE__ */ jsx(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ jsxs(Button, { type: "button", variant: "outline", className: cn("h-10 w-full justify-start truncate bg-transparent px-3 text-left font-normal", !hasValue && "text-muted-foreground", className), children: [
      /* @__PURE__ */ jsx(CalendarIcon, { className: "mr-2 h-4 w-4 shrink-0" }),
      /* @__PURE__ */ jsx("span", { className: "truncate", children: formatRangeLabel(value.startDate, value.endDate, placeholder) })
    ] }) }),
    /* @__PURE__ */ jsx(PopoverContent, { className: "w-auto p-0", align: "start", children: /* @__PURE__ */ jsx(
      Calendar,
      {
        mode: "range",
        selected,
        defaultMonth: selected?.from ?? selected?.to,
        onDayClick: handleDayClick,
        onDayMouseEnter: (date) => {
          if (value.startDate && !value.endDate) setHoveredDate(date);
        },
        onDayMouseLeave: () => setHoveredDate(void 0),
        modifiers: { rangePreview: isPreviewDate },
        modifiersClassNames: { rangePreview: "[&>button]:bg-primary/20 [&>button]:text-foreground" }
      }
    ) })
  ] });
}
var DateRangeCalendar = React.memo(DateRangeCalendarImpl);
DateRangeCalendar.displayName = "DateRangeCalendar";

export {
  parseIsoDate,
  toIsoDate,
  formatRangeLabel,
  DateRangeCalendar
};
