"use client";
import {
  fadeUp
} from "./chunk-R55BB3VT.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/react/feedback/EmptyState.tsx
import { motion } from "framer-motion";
import { Inbox } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, onAction, children }) {
  return /* @__PURE__ */ jsxs(
    motion.div,
    {
      variants: fadeUp,
      initial: "hidden",
      animate: "visible",
      className: "flex flex-col items-center justify-center gap-3 px-4 py-14 text-center",
      children: [
        /* @__PURE__ */ jsx("div", { className: "rounded-full bg-muted p-3", children: /* @__PURE__ */ jsx(Icon, { className: "h-6 w-6 text-muted-foreground", "aria-hidden": true }) }),
        /* @__PURE__ */ jsxs("div", { className: "max-w-sm space-y-1", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-foreground", children: title }),
          description && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: description })
        ] }),
        actionLabel && onAction && /* @__PURE__ */ jsx(Button, { size: "sm", variant: "outline", onClick: onAction, children: actionLabel }),
        children
      ]
    }
  );
}

export {
  EmptyState
};
