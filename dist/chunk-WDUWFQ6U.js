"use client";
import {
  SecretField
} from "./chunk-YVPCJIDO.js";
import {
  cardMotion
} from "./chunk-5T6WZNXN.js";
import {
  FORM_GRID_WIDE
} from "./chunk-FLCLNWN5.js";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";

// src/react/central/detail/SecretFieldsCard.tsx
import { motion } from "framer-motion";
import { jsx, jsxs } from "react/jsx-runtime";
function SecretFieldsCard({ fields, data, draft, setDraft, readOnly }) {
  return /* @__PURE__ */ jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.1 }, children: /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsx(CardTitle, { className: "text-base", children: "Campos privados" }),
      /* @__PURE__ */ jsx(CardDescription, { children: "Criptografados no servidor. O valor salvo nunca \xE9 exibido." })
    ] }),
    /* @__PURE__ */ jsx(CardContent, { className: FORM_GRID_WIDE, children: fields.map((field) => /* @__PURE__ */ jsx(
      SecretField,
      {
        field,
        state: data.secrets[field.key] ?? { configured: false, source: "none", unreadable: false },
        action: draft.secrets[field.key],
        onChange: (action) => setDraft({ ...draft, secrets: { ...draft.secrets, [field.key]: action } }),
        disabled: readOnly,
        encryptionAvailable: data.encryptionKeyConfigured
      },
      `${field.key}-${data.updatedAt ?? ""}`
    )) })
  ] }) });
}

export {
  SecretFieldsCard
};
