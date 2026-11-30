"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useContext } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
const GuiasOptionsContext = createContext(null);
export function GuiasOptionsProvider({ options, children }) {
    return _jsx(GuiasOptionsContext.Provider, { value: options, children: children });
}
export function useGuiasOptions() {
    const options = useContext(GuiasOptionsContext);
    if (!options)
        throw new Error("@nandobfer/integracoes/guias: use os componentes dentro de guiasClient({ ... })");
    return options;
}
export const formatGuideDateTime = (iso) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
export const newStepId = (options) => options.newStepId?.() ?? (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `passo-${Date.now()}`);
/** Aviso em destaque (amarelo), com título e ações opcionais. */
export function Notice({ title, children, actions }) {
    return (_jsxs("div", { role: "status", className: "rounded-md border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-sm", children: [title && _jsx("p", { className: "font-medium", children: title }), children && _jsx("div", { className: "text-muted-foreground", children: children }), actions && _jsx("div", { className: "mt-1", children: actions })] }));
}
