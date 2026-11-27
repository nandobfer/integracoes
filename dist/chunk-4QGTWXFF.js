"use client";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/ui/time-slot-list.tsx
import { useEffect, useMemo, useRef } from "react";
import { jsx } from "react/jsx-runtime";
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
  return /* @__PURE__ */ jsx(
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
        return /* @__PURE__ */ jsx(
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

export {
  timeToMinutes,
  minutesToTime,
  buildTimeSlots,
  TimeSlotList
};
