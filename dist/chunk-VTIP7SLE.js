"use client";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "./chunk-MROGUQF5.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/ui/option-tabs.tsx
import { useRef } from "react";
import { Info } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function OptionTabs({
  options,
  value,
  onChange,
  id,
  disabled = false,
  size = "sm",
  className,
  ...aria
}) {
  const refs = useRef([]);
  const enabled = options.map((option, index) => ({ option, index })).filter(({ option }) => !disabled && !option.disabled);
  const select = (index) => {
    const option = options[index];
    if (!option || disabled || option.disabled) return;
    onChange(option.value);
    refs.current[index]?.focus();
  };
  const onKeyDown = (event, index) => {
    if (enabled.length === 0) return;
    const position = enabled.findIndex((item) => item.index === index);
    let target;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") target = enabled[(position + 1) % enabled.length]?.index;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") target = enabled[(position - 1 + enabled.length) % enabled.length]?.index;
    else if (event.key === "Home") target = enabled[0]?.index;
    else if (event.key === "End") target = enabled[enabled.length - 1]?.index;
    if (target === void 0) return;
    event.preventDefault();
    select(target);
  };
  const selectedIndex = options.findIndex((option) => option.value === value);
  return /* @__PURE__ */ jsx(
    "div",
    {
      id,
      role: "radiogroup",
      "aria-label": aria["aria-label"],
      "aria-labelledby": aria["aria-labelledby"],
      "aria-disabled": disabled || void 0,
      className: cn("flex gap-1 rounded-lg bg-muted p-1", disabled && "opacity-60", className),
      children: options.map((option, index) => {
        const isActive = option.value === value;
        const isDisabled = disabled || option.disabled;
        const focusable = selectedIndex >= 0 ? isActive : index === 0;
        const button = /* @__PURE__ */ jsxs(
          "button",
          {
            ref: (node) => {
              refs.current[index] = node;
            },
            type: "button",
            role: "radio",
            "aria-checked": isActive,
            disabled: isDisabled,
            tabIndex: focusable ? 0 : -1,
            title: option.title,
            "aria-label": option.title,
            onClick: () => select(index),
            onKeyDown: (event) => onKeyDown(event, index),
            className: cn(
              "flex-1 whitespace-nowrap rounded-md font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed",
              option.tooltip && "inline-flex items-center justify-center gap-1.5",
              size === "xs" ? "px-2 py-1 text-[11px]" : size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
              isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            ),
            children: [
              option.label,
              option.tooltip && /* @__PURE__ */ jsx(Info, { className: "h-3.5 w-3.5 shrink-0 opacity-70", "aria-hidden": true })
            ]
          },
          option.value
        );
        if (!option.tooltip) return button;
        return /* @__PURE__ */ jsx(TooltipProvider, { delayDuration: 200, children: /* @__PURE__ */ jsxs(Tooltip, { children: [
          /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: button }),
          /* @__PURE__ */ jsx(TooltipContent, { className: "max-w-xs text-xs", children: option.tooltip })
        ] }) }, option.value);
      })
    }
  );
}

export {
  OptionTabs
};
