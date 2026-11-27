"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { Dialog, DialogContent } from "../ui/dialog.js";
import { dialogPanelMotion } from "../motion/dialog-panel-motion.js";
import { isSearchEscape } from "./DebugSearchBar.js";
/**
 * Modal de logs de debug (integrações e outras fontes do app). O X absoluto do `DialogContent` do core (sempre o
 * último filho) é ocultado; o Fechar próprio entra na barra do terminal via `DialogClose`. Esc: com
 * texto na busca, limpa a busca; senão, fecha.
 */
export function DebugLogsDialog({ openKey, onOpenChange, children }) {
    return (_jsx(Dialog, { open: openKey !== null, onOpenChange: onOpenChange, children: _jsx(DialogContent, { className: "max-w-5xl overflow-hidden p-0 [&>button:last-child]:hidden", onEscapeKeyDown: (event) => {
                // Esse Esc é da busca (limpar o campo), não do modal.
                if (isSearchEscape(event))
                    event.preventDefault();
            }, children: _jsx(AnimatePresence, { mode: "wait", children: openKey && (_jsx(motion.div, { ...dialogPanelMotion, className: "p-6", children: children }, openKey)) }) }) }));
}
