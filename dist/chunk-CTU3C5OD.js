"use client";
import {
  IntegrationEditor
} from "./chunk-ILB37GNQ.js";
import {
  useIntegrationStatusLive
} from "./chunk-CI2JFA3E.js";
import {
  useIntegration
} from "./chunk-G3VHPUDQ.js";

// src/react/central/IntegrationDetailPage.tsx
import { Loader2 } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function IntegrationDetailPage({ id }) {
  const { data, isLoading, isError } = useIntegration(id);
  useIntegrationStatusLive([id]);
  if (isLoading) {
    return /* @__PURE__ */ jsxs("div", { className: "flex min-h-[50vh] items-center justify-center", role: "status", children: [
      /* @__PURE__ */ jsx(Loader2, { className: "h-8 w-8 animate-spin text-muted-foreground" }),
      /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Carregando integra\xE7\xE3o..." })
    ] });
  }
  if (isError || !data) {
    return /* @__PURE__ */ jsx("p", { className: "rounded-lg border border-destructive p-6 text-destructive", children: "Integra\xE7\xE3o n\xE3o encontrada ou sem acesso." });
  }
  return /* @__PURE__ */ jsx(IntegrationEditor, { id, data });
}

export {
  IntegrationDetailPage
};
