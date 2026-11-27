"use client";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "./chunk-MROGUQF5.js";
import {
  Label
} from "./chunk-O6BIWLBV.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/SwaggerDocsField.tsx
import { BookOpen, Compass, Lock } from "lucide-react";
import { SWAGGER_URL_DESCRIPTION } from "@nandobfer/integracoes/modules/index";
import { jsx, jsxs } from "react/jsx-runtime";
var MANAGED_SWAGGER_DESCRIPTION = "Gerada e servida pelo pr\xF3prio app a partir do c\xF3digo; n\xE3o pode ser alterada. Entregue a terceiros a p\xE1gina /api/docs.";
function exploreBlockedReason({
  savedUrl,
  dirty,
  canExplore
}) {
  if (!canExplore) return "Sem permiss\xE3o para explorar a API desta integra\xE7\xE3o";
  if (!savedUrl) return "Cadastre e salve a URL da documenta\xE7\xE3o para explorar";
  if (dirty) return "Salve ou desfa\xE7a as altera\xE7\xF5es para explorar";
  return null;
}
function SwaggerDocsField({ value, onChange, savedUrl, dirty, canExplore, disabled, managed, onExplore }) {
  const blocked = exploreBlockedReason({ savedUrl, dirty, canExplore });
  const button = /* @__PURE__ */ jsxs(Button, { type: "button", variant: "outline", onClick: onExplore, disabled: blocked !== null, className: "shrink-0", children: [
    /* @__PURE__ */ jsx(Compass, { className: "mr-2 h-4 w-4" }),
    " Explorar"
  ] });
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsxs(Label, { htmlFor: "field-swagger-url", className: "flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsx(BookOpen, { className: "h-3.5 w-3.5 text-primary" }),
      " Documenta\xE7\xE3o Swagger (OpenAPI)",
      managed && /* @__PURE__ */ jsx(Lock, { className: "h-3 w-3 text-muted-foreground", "aria-label": "Gerenciada pelo app" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ jsx(
        Input,
        {
          id: "field-swagger-url",
          value,
          onChange: (event) => onChange(event.target.value),
          placeholder: "https://servico.exemplo.com/openapi.json",
          disabled,
          readOnly: managed,
          className: cn("font-mono text-xs", managed && "bg-muted text-muted-foreground")
        }
      ),
      blocked ? /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
        /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx("span", { tabIndex: 0, children: button }) }),
        /* @__PURE__ */ jsx(TooltipContent, { children: blocked })
      ] }) }) : button
    ] }),
    /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: managed ? MANAGED_SWAGGER_DESCRIPTION : SWAGGER_URL_DESCRIPTION })
  ] });
}

export {
  MANAGED_SWAGGER_DESCRIPTION,
  exploreBlockedReason,
  SwaggerDocsField
};
