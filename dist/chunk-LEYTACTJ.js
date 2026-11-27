"use client";
import {
  Label
} from "./chunk-O6BIWLBV.js";

// src/react/ui/field.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function Field({ id, label, error, children, className }) {
  return /* @__PURE__ */ jsxs("div", { className: className ?? "space-y-1.5", children: [
    /* @__PURE__ */ jsx(Label, { htmlFor: id, className: "text-xs font-semibold", children: label }),
    children,
    error && /* @__PURE__ */ jsx("p", { role: "alert", className: "text-xs text-destructive", children: error })
  ] });
}

export {
  Field
};
