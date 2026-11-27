"use client";
import {
  SecretValueInput
} from "./chunk-MNGRXZVF.js";
import {
  Label
} from "./chunk-O6BIWLBV.js";

// src/react/central/SecretField.tsx
import { AlertTriangle, KeyRound } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var SOURCE_LABEL = {
  db: "Configurado",
  env: "Configurado no .env",
  none: "N\xE3o configurado"
};
function SecretField({ field, state, action, onChange, disabled, encryptionAvailable }) {
  const inputId = `secret-${field.key}`;
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsxs(Label, { htmlFor: inputId, className: "flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsx(KeyRound, { className: "h-3.5 w-3.5 text-muted-foreground" }),
      field.label,
      field.required && /* @__PURE__ */ jsx("span", { className: "text-destructive", children: "*" })
    ] }),
    /* @__PURE__ */ jsx(
      SecretValueInput,
      {
        id: inputId,
        label: field.label,
        configured: state.configured,
        statusLabel: SOURCE_LABEL[state.source],
        action,
        onChange,
        disabled,
        editBlockedReason: encryptionAvailable ? null : "Chave de criptografia ausente no servidor",
        multiline: field.multiline
      }
    ),
    state.unreadable && /* @__PURE__ */ jsxs("p", { className: "flex items-center gap-1 text-xs text-amber-600", children: [
      /* @__PURE__ */ jsx(AlertTriangle, { className: "h-3.5 w-3.5" }),
      " O valor salvo n\xE3o p\xF4de ser lido com a chave atual; defina-o novamente."
    ] }),
    field.description && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: field.description })
  ] });
}

export {
  SecretField
};
