"use client";
import {
  TokenField
} from "./chunk-OHD57DZP.js";
import {
  PublicField
} from "./chunk-5UFZCJOK.js";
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

// src/react/central/detail/PublicFieldsCard.tsx
import { AnimatePresence, motion } from "framer-motion";
import { isPublicFieldVisible } from "@nandobfer/integracoes/modules/index";
import { jsx, jsxs } from "react/jsx-runtime";
var conditionalFieldMotion = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.2, ease: "easeOut" }
};
function PublicFieldsCard({ fields, data, publicValues, setPublic, readOnly }) {
  const visibleFields = fields.filter((field) => isPublicFieldVisible(field, fields, publicValues));
  return /* @__PURE__ */ jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.05 }, children: /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsx(CardTitle, { className: "text-base", children: "Campos p\xFAblicos" }),
      /* @__PURE__ */ jsx(CardDescription, { children: "Salvos em texto simples; vis\xEDveis para quem acessa esta integra\xE7\xE3o." })
    ] }),
    /* @__PURE__ */ jsx(CardContent, { className: FORM_GRID_WIDE, children: /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: visibleFields.map((field) => /* @__PURE__ */ jsx(motion.div, { ...conditionalFieldMotion, children: field.kind === "token" ? /* @__PURE__ */ jsx(
      TokenField,
      {
        field,
        value: String(publicValues[field.key] ?? ""),
        onChange: (value) => setPublic(field.key, value),
        disabled: readOnly,
        hasSavedValue: Boolean(data.publicValues[field.key])
      }
    ) : /* @__PURE__ */ jsx(
      PublicField,
      {
        field,
        value: publicValues[field.key] ?? "",
        onChange: (value) => setPublic(field.key, value),
        disabled: readOnly
      }
    ) }, field.key)) }) })
  ] }) });
}

export {
  PublicFieldsCard
};
