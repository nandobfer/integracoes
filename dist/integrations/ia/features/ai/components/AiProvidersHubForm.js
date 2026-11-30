"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { DetailHeader } from "../../../../../react/central/detail/DetailHeader.js";
import { AiProvidersTab } from "./AiProvidersTab.js";
/**
 * Página "Provedores de IA" (OPE-230): a lista dos provedores fixos e customizados (status, teste, página de cada um)
 * e "Adicionar provedor customizado". Sem campos próprios: cada provedor se configura na própria página.
 */
export function AiProvidersHubForm({ def, data }) {
    return (_jsxs(motion.div, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: false }), _jsx(AiProvidersTab, {})] }, "form"));
}
