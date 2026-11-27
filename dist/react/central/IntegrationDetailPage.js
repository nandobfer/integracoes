"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Loader2 } from "lucide-react";
import { useIntegration } from "../hooks/useIntegrations.js";
import { useIntegrationStatusLive } from "../hooks/useIntegrationStatusLive.js";
import { IntegrationEditor } from "./detail/IntegrationEditor.js";
export { buildIntegrationPatch, FIELD_GRID } from "./detail/draft.js";
export function IntegrationDetailPage({ id }) {
    const { data, isLoading, isError } = useIntegration(id);
    useIntegrationStatusLive([id]);
    if (isLoading) {
        return (_jsxs("div", { className: "flex min-h-[50vh] items-center justify-center", role: "status", children: [_jsx(Loader2, { className: "h-8 w-8 animate-spin text-muted-foreground" }), _jsx("span", { className: "sr-only", children: "Carregando integra\u00E7\u00E3o..." })] }));
    }
    if (isError || !data) {
        return _jsx("p", { className: "rounded-lg border border-destructive p-6 text-destructive", children: "Integra\u00E7\u00E3o n\u00E3o encontrada ou sem acesso." });
    }
    return _jsx(IntegrationEditor, { id: id, data: data });
}
