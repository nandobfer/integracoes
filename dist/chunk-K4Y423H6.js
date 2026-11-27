"use client";

// src/react/ui/in-development-badge.tsx
import { jsx } from "react/jsx-runtime";
var InDevelopmentBadge = ({ className = "" }) => /* @__PURE__ */ jsx(
  "span",
  {
    className: `inline-flex items-center rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning ring-1 ring-warning/30 ${className}`,
    title: "Recurso em desenvolvimento",
    children: "Em desenvolvimento"
  }
);

export {
  InDevelopmentBadge
};
