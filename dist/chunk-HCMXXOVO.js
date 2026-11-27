"use client";
import {
  Label
} from "./chunk-O6BIWLBV.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";

// src/react/central/explorer/ClientTokenField.tsx
import { KeyRound } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function ClientTokenField({ value, onChange }) {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
    /* @__PURE__ */ jsxs(Label, { htmlFor: "explorer-client-token", className: "flex items-center gap-1.5 text-xs font-semibold", children: [
      /* @__PURE__ */ jsx(KeyRound, { className: "h-3.5 w-3.5 text-primary", "aria-hidden": true }),
      " Token de sistema (Authorization: Bearer)"
    ] }),
    /* @__PURE__ */ jsx(
      Input,
      {
        id: "explorer-client-token",
        type: "password",
        autoComplete: "off",
        value,
        onChange: (event) => onChange(event.target.value),
        placeholder: "mt_sys_\u2026",
        className: "font-mono text-xs"
      }
    )
  ] });
}

export {
  ClientTokenField
};
