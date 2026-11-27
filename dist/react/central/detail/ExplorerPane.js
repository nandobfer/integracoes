"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { IntegrationExplorer } from "../explorer/IntegrationExplorer.js";
/** Explorador da API, que substitui o formulário na coluna da esquerda. */
export function ExplorerPane({ id, integrationName, swaggerUrl, onBack }) {
    return (_jsx(motion.div, { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: 24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "min-w-0", children: _jsx(IntegrationExplorer, { id: id, integrationName: integrationName, swaggerUrl: swaggerUrl, onBack: onBack }) }, "explorer"));
}
