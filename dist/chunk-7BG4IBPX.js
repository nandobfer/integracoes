"use client";
import {
  SwaggerDocsField
} from "./chunk-KUZJT736.js";
import {
  cardMotion
} from "./chunk-5T6WZNXN.js";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";

// src/react/central/detail/ApiDocsCard.tsx
import { motion } from "framer-motion";
import { jsx, jsxs } from "react/jsx-runtime";
function ApiDocsCard({ data, draft, setDraft, dirty, readOnly, onExplore }) {
  return /* @__PURE__ */ jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.03 }, children: /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsx(CardTitle, { className: "text-base", children: "Documenta\xE7\xE3o da API" }),
      /* @__PURE__ */ jsx(CardDescription, { children: data.explorerAuth ? `O explorador autentica as chamadas no servidor: ${data.explorerAuth}.` : "Sem autentica\xE7\xE3o autom\xE1tica: o explorador chama a API sem credenciais." })
    ] }),
    /* @__PURE__ */ jsx(CardContent, { children: /* @__PURE__ */ jsx(
      SwaggerDocsField,
      {
        value: draft.swaggerUrl,
        onChange: (swaggerUrl) => setDraft((prev) => ({ ...prev, swaggerUrl })),
        savedUrl: data.swaggerUrl,
        dirty,
        canExplore: true,
        disabled: readOnly,
        managed: data.swaggerUrlManaged === true,
        onExplore
      }
    ) })
  ] }) });
}

export {
  ApiDocsCard
};
