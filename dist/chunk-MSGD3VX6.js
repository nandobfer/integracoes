"use client";
import {
  isSearchEscape
} from "./chunk-S32ALEK4.js";
import {
  dialogPanelMotion
} from "./chunk-LAUSURZI.js";
import {
  Dialog,
  DialogContent
} from "./chunk-Y7LKQC6G.js";

// src/react/central/DebugLogsDialog.tsx
import { AnimatePresence, motion } from "framer-motion";
import { jsx } from "react/jsx-runtime";
function DebugLogsDialog({ openKey, onOpenChange, children }) {
  return /* @__PURE__ */ jsx(Dialog, { open: openKey !== null, onOpenChange, children: /* @__PURE__ */ jsx(
    DialogContent,
    {
      className: "max-w-5xl overflow-hidden p-0 [&>button:last-child]:hidden",
      onEscapeKeyDown: (event) => {
        if (isSearchEscape(event)) event.preventDefault();
      },
      children: /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", children: openKey && /* @__PURE__ */ jsx(motion.div, { ...dialogPanelMotion, className: "p-6", children }, openKey) })
    }
  ) });
}

export {
  DebugLogsDialog
};
