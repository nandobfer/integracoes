"use client";
import {
  Card,
  CardContent
} from "./chunk-KD6EFCN2.js";

// src/react/central/DebugLogsPanel.tsx
import { AnimatePresence, motion } from "framer-motion";
import { jsx } from "react/jsx-runtime";
function DebugLogsPanel({ visible, debugHeight, logsCardRef, panelId, testId, children }) {
  return /* @__PURE__ */ jsx(AnimatePresence, { children: visible && /* @__PURE__ */ jsx(
    motion.aside,
    {
      id: panelId,
      initial: { opacity: 0, x: 32 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: 32 },
      transition: { type: "spring", stiffness: 260, damping: 28 },
      className: "sticky top-0 min-w-0",
      style: { height: debugHeight ? Math.max(debugHeight, 360) : void 0 },
      "data-testid": testId,
      children: /* @__PURE__ */ jsx(Card, { ref: logsCardRef, className: "flex h-full min-h-[360px] flex-col", children: /* @__PURE__ */ jsx(CardContent, { className: "flex min-h-0 flex-1 flex-col pt-6", children }) })
    },
    "debug"
  ) });
}

export {
  DebugLogsPanel
};
