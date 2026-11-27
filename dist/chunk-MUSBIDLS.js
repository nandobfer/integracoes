"use client";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/ui/skeleton.tsx
import { jsx } from "react/jsx-runtime";
function Skeleton({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx("div", { className: cn("animate-pulse rounded-md bg-muted", className), ...props });
}

export {
  Skeleton
};
