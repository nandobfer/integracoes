"use client";
import {
  Label
} from "./chunk-O6BIWLBV.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/SegmentedField.tsx
import { AnimatePresence, motion } from "framer-motion";
import { jsx, jsxs } from "react/jsx-runtime";
function SegmentedField({ field, value, onChange, disabled }) {
  const labelId = `field-${field.key}-label`;
  const current = value || String(field.defaultValue ?? "");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsxs(Label, { id: labelId, children: [
      field.label,
      field.required && /* @__PURE__ */ jsx("span", { className: "text-destructive", children: " *" })
    ] }),
    /* @__PURE__ */ jsx("div", { role: "radiogroup", "aria-labelledby": labelId, className: "inline-flex h-10 w-full rounded-md border bg-muted/40 p-1", children: (field.options ?? []).map((option) => {
      const selected = option.value === current;
      return /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          role: "radio",
          "aria-checked": selected,
          disabled,
          onClick: () => !selected && onChange(option.value),
          className: cn(
            "relative flex-1 rounded-sm px-3 text-sm font-medium transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
            selected ? "text-foreground" : "text-muted-foreground hover:text-foreground"
          ),
          children: [
            /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: selected && /* @__PURE__ */ jsx(
              motion.span,
              {
                "aria-hidden": true,
                className: "absolute inset-0 rounded-sm bg-background shadow-sm",
                initial: { opacity: 0, scale: 0.94 },
                animate: { opacity: 1, scale: 1 },
                exit: { opacity: 0, scale: 0.94 },
                transition: { duration: 0.18, ease: "easeOut" }
              },
              "active"
            ) }),
            /* @__PURE__ */ jsx("span", { className: "relative", children: option.label })
          ]
        },
        option.value
      );
    }) }),
    field.description && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: field.description })
  ] });
}

export {
  SegmentedField
};
