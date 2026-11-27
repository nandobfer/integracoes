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

// src/react/ui/date-picker.tsx
import * as React from "react";
import { format, isValid, parse } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function parseValue(value) {
  if (!value) return void 0;
  const parsed = parse(value, "yyyy-MM-dd", /* @__PURE__ */ new Date());
  return isValid(parsed) ? parsed : void 0;
}
function DatePicker({
  value,
  onChange,
  disabled,
  fromDate,
  toDate,
  placeholder = "Selecionar data",
  id,
  className,
  inputDisabled
}) {
  const [open, setOpen] = React.useState(false);
  const selected = parseValue(value);
  const display = selected ? format(selected, "dd/MM/yyyy") : placeholder;
  return /* @__PURE__ */ jsxs(Popover, { open, onOpenChange: setOpen, children: [
    /* @__PURE__ */ jsx(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ jsxs(
      Button,
      {
        id,
        type: "button",
        variant: "outline",
        disabled: inputDisabled,
        className: cn(
          "w-full justify-start text-left font-normal h-10 truncate px-3",
          !selected && "text-muted-foreground",
          className
        ),
        children: [
          /* @__PURE__ */ jsx(CalendarIcon, { className: "mr-2 h-4 w-4 shrink-0" }),
          /* @__PURE__ */ jsx("span", { className: "truncate", children: display })
        ]
      }
    ) }),
    /* @__PURE__ */ jsx(PopoverContent, { className: "w-auto p-0", align: "start", children: /* @__PURE__ */ jsx(
      Calendar,
      {
        mode: "single",
        selected,
        defaultMonth: selected ?? fromDate,
        startMonth: fromDate,
        endMonth: toDate,
        disabled,
        onSelect: (date) => {
          if (!date) return;
          onChange(format(date, "yyyy-MM-dd"));
          setOpen(false);
        }
      }
    ) })
  ] });
}

export {
  DatePicker
};
