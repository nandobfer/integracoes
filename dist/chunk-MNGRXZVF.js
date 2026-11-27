"use client";
import {
  IconAction
} from "./chunk-KNP4NXIX.js";
import {
  Textarea
} from "./chunk-ECMSNYW3.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/ui/secret-value-input.tsx
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eraser, Pencil, Undo2 } from "lucide-react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var swap = { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 4 }, transition: { duration: 0.18 } };
function SecretValueInput({ id, label, configured, statusLabel, action, onChange, disabled, editBlockedReason, allowClear = true, initiallyEditing = false, multiline = false }) {
  const [editing, setEditing] = useState(initiallyEditing);
  const mode = action?.action === "clear" ? "clear" : editing || action?.action === "set" ? "set" : "keep";
  const reset = () => {
    setEditing(false);
    onChange(void 0);
  };
  return /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: mode === "set" ? /* @__PURE__ */ jsxs(motion.div, { ...swap, className: "flex gap-2", children: [
    multiline ? /* @__PURE__ */ jsx(
      Textarea,
      {
        id,
        vim: false,
        autoComplete: "off",
        spellCheck: false,
        autoFocus: !initiallyEditing,
        rows: 5,
        className: "font-mono text-xs [-webkit-text-security:disc]",
        placeholder: `Cole ${label.toLowerCase()}`,
        value: action?.action === "set" ? action.value : "",
        onChange: (event) => onChange(event.target.value ? { action: "set", value: event.target.value } : void 0),
        disabled
      }
    ) : /* @__PURE__ */ jsx(
      Input,
      {
        id,
        type: "password",
        autoComplete: "new-password",
        autoFocus: !initiallyEditing,
        placeholder: `Novo valor para ${label.toLowerCase()}`,
        value: action?.action === "set" ? action.value : "",
        onChange: (event) => onChange(event.target.value ? { action: "set", value: event.target.value } : void 0),
        disabled
      }
    ),
    !initiallyEditing && /* @__PURE__ */ jsx(IconAction, { label: "Desfazer", icon: Undo2, onClick: reset, className: "h-10 w-10" })
  ] }, "set") : /* @__PURE__ */ jsxs(
    motion.div,
    {
      ...swap,
      className: cn("flex h-10 items-center justify-between gap-2 rounded-md border px-3", mode === "clear" ? "border-destructive/40 bg-destructive/5" : "bg-muted/40"),
      children: [
        /* @__PURE__ */ jsx("span", { className: "flex items-center gap-2 text-sm", children: mode === "clear" ? /* @__PURE__ */ jsx("span", { className: "text-destructive", children: "Ser\xE1 removido ao salvar" }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("span", { className: cn(configured ? "text-foreground" : "text-muted-foreground"), children: statusLabel }),
          configured && /* @__PURE__ */ jsx("span", { className: "tracking-widest text-muted-foreground", children: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" })
        ] }) }),
        /* @__PURE__ */ jsx("span", { className: "-mr-2 flex items-center", children: mode === "clear" ? /* @__PURE__ */ jsx(IconAction, { label: "Desfazer", icon: Undo2, onClick: reset }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(
            IconAction,
            {
              label: configured ? "Substituir" : "Definir",
              icon: Pencil,
              disabledReason: editBlockedReason ?? (disabled ? "Indispon\xEDvel" : null),
              onClick: () => setEditing(true)
            }
          ),
          configured && allowClear && /* @__PURE__ */ jsx(IconAction, { label: "Limpar", icon: Eraser, tone: "danger", disabledReason: disabled ? "Indispon\xEDvel" : null, onClick: () => onChange({ action: "clear" }) })
        ] }) })
      ]
    },
    mode
  ) });
}

export {
  SecretValueInput
};
