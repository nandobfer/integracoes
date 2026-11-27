"use client";

// src/react/metrics/PanelMessage.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function PanelMessage({ icon: Icon, tone = "muted", title, description, children }) {
  const color = tone === "destructive" ? "text-destructive" : tone === "warning" ? "text-warning" : "text-muted-foreground";
  return /* @__PURE__ */ jsxs("div", { className: "flex gap-2 rounded-md bg-muted/40 p-2 text-[11px]", role: tone === "muted" ? "status" : "alert", children: [
    /* @__PURE__ */ jsx(Icon, { className: `mt-0.5 h-3.5 w-3.5 shrink-0 ${color}`, "aria-hidden": true }),
    /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1 space-y-1", children: [
      /* @__PURE__ */ jsx("p", { className: "font-medium text-foreground", children: title }),
      description && /* @__PURE__ */ jsx("p", { className: "text-muted-foreground", children: description }),
      children
    ] })
  ] });
}

export {
  PanelMessage
};
