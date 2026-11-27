"use client";
import {
  TimeSlotList
} from "./chunk-4QGTWXFF.js";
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

// src/react/ui/time-picker.tsx
import { useState } from "react";
import { Clock } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function TimePicker({ id, value, onChange, placeholder = "Selecionar hor\xE1rio", disabled, className, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, ...list }) {
  const [open, setOpen] = useState(false);
  return /* @__PURE__ */ jsxs(Popover, { open, onOpenChange: setOpen, children: [
    /* @__PURE__ */ jsx(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ jsxs(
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
          /* @__PURE__ */ jsx(Clock, { className: "mr-2 h-4 w-4 shrink-0" }),
          /* @__PURE__ */ jsx("span", { className: "truncate", children: value || placeholder })
        ]
      }
    ) }),
    /* @__PURE__ */ jsx(PopoverContent, { className: "w-36 p-1", align: "start", children: /* @__PURE__ */ jsx(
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

export {
  TimePicker
};
