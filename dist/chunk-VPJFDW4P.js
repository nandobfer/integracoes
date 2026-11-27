"use client";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/react/central/detail/DetailActions.tsx
import { Loader2, Save, Undo2 } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function DetailActions({ dirty, pending, onUndo }) {
  return /* @__PURE__ */ jsxs("div", { className: "flex justify-end gap-2 border-t border-gray-200 pt-6 dark:border-gray-700", children: [
    /* @__PURE__ */ jsxs(Button, { type: "button", variant: "outline", onClick: onUndo, disabled: !dirty || pending, children: [
      /* @__PURE__ */ jsx(Undo2, { className: "mr-2 h-4 w-4" }),
      " Desfazer"
    ] }),
    /* @__PURE__ */ jsxs(Button, { type: "submit", disabled: !dirty || pending, children: [
      pending ? /* @__PURE__ */ jsx(Loader2, { className: "mr-2 h-4 w-4 animate-spin" }) : /* @__PURE__ */ jsx(Save, { className: "mr-2 h-4 w-4" }),
      "Salvar"
    ] })
  ] });
}

export {
  DetailActions
};
