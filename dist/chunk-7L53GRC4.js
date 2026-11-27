"use client";
import {
  IntegrationExplorer
} from "./chunk-QI3FUKDK.js";

// src/react/central/detail/ExplorerPane.tsx
import { motion } from "framer-motion";
import { jsx } from "react/jsx-runtime";
function ExplorerPane({ id, integrationName, swaggerUrl, onBack }) {
  return /* @__PURE__ */ jsx(
    motion.div,
    {
      initial: { opacity: 0, x: 24 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: 24 },
      transition: { duration: 0.22, ease: "easeOut" },
      className: "min-w-0",
      children: /* @__PURE__ */ jsx(IntegrationExplorer, { id, integrationName, swaggerUrl, onBack })
    },
    "explorer"
  );
}

export {
  ExplorerPane
};
