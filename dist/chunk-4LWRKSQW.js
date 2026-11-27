"use client";
import {
  Skeleton
} from "./chunk-MUSBIDLS.js";

// src/integrations/ia/features/subscription-usage/components/SubscriptionUsageSkeleton.tsx
import { USAGE_CHART_HEIGHT, USAGE_HEADER_ROW, USAGE_WINDOWS_GRID } from "@nandobfer/integracoes/modules/integrations/ia/features/subscription-usage/components/layout";
import { jsx, jsxs } from "react/jsx-runtime";
function SubscriptionUsageSkeleton() {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", role: "status", "aria-label": "Carregando consumo da assinatura", children: [
    /* @__PURE__ */ jsxs("div", { className: USAGE_HEADER_ROW, children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx(Skeleton, { className: "h-8 w-24" }),
        /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-80" })
      ] }),
      /* @__PURE__ */ jsx(Skeleton, { className: "mt-1 h-3 w-36" })
    ] }),
    /* @__PURE__ */ jsx("div", { className: USAGE_WINDOWS_GRID, children: [0, 1, 2].map((index) => /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
      /* @__PURE__ */ jsx(Skeleton, { className: "h-3 w-full" }),
      /* @__PURE__ */ jsx(Skeleton, { className: "h-1.5 w-full" })
    ] }, index)) }),
    /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsx(Skeleton, { className: "w-full", style: { height: USAGE_CHART_HEIGHT } }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-40" }),
        /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-56" })
      ] })
    ] })
  ] });
}

export {
  SubscriptionUsageSkeleton
};
