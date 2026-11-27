"use client";
import {
  IntegrationList
} from "./chunk-L6KVHTQY.js";
import {
  IntegrationDetailPage
} from "./chunk-CTU3C5OD.js";
import {
  useIntegrations
} from "./chunk-G3VHPUDQ.js";
import {
  useClientAdapter,
  useIntegrationsRegistry
} from "./chunk-BKTMTSRT.js";

// src/react/central/IntegrationsCentral.tsx
import { Loader2 } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function IntegrationsCentral({ slug }) {
  const registry = useIntegrationsRegistry();
  const match = registry.match(slug);
  if (!match) return /* @__PURE__ */ jsx(NotFound, {});
  if (match.kind === "list") return /* @__PURE__ */ jsx(IntegrationList, {});
  if (match.kind === "redirect") return /* @__PURE__ */ jsx(NotFound, {});
  if (match.rest.length === 0) return /* @__PURE__ */ jsx(IntegrationDetailPage, { id: match.id });
  return /* @__PURE__ */ jsx(IntegrationSubPath, { id: match.id, slug, rest: match.rest });
}
function matchPage(pages, rest) {
  for (const page of pages) {
    const pattern = page.path.split("/").filter(Boolean);
    if (pattern.length !== rest.length) continue;
    const params = {};
    let ok = true;
    for (let index = 0; index < pattern.length; index++) {
      const part = pattern[index];
      if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(rest[index]);
      else if (part !== rest[index]) ok = false;
    }
    if (ok) return { page, params };
  }
  return null;
}
function IntegrationSubPath({ id, slug, rest }) {
  const registry = useIntegrationsRegistry();
  const adapter = useClientAdapter(registry.get(id));
  const found = adapter?.pages ? matchPage(adapter.pages, rest) : null;
  const list = useIntegrations();
  if (found) {
    const Page = found.page.component;
    return /* @__PURE__ */ jsx(Page, { params: found.params, rest });
  }
  const path = `${registry.basePath}/${slug.join("/")}`;
  const dynamic = list.data?.find((item) => item.path === path);
  if (dynamic) return /* @__PURE__ */ jsx(IntegrationDetailPage, { id: dynamic.id });
  if (list.isLoading) {
    return /* @__PURE__ */ jsxs("div", { className: "flex min-h-[50vh] items-center justify-center", role: "status", children: [
      /* @__PURE__ */ jsx(Loader2, { className: "h-8 w-8 animate-spin text-muted-foreground" }),
      /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Carregando integra\xE7\xE3o..." })
    ] });
  }
  return /* @__PURE__ */ jsx(NotFound, {});
}
function NotFound() {
  return /* @__PURE__ */ jsx("p", { className: "rounded-lg border border-destructive p-6 text-destructive", children: "Integra\xE7\xE3o n\xE3o encontrada ou sem acesso." });
}

export {
  IntegrationsCentral
};
