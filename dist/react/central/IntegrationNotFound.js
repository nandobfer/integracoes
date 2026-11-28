"use client";
import { Fragment as _Fragment, jsx as _jsx } from "react/jsx-runtime";
import { useIntegrationsContext } from "../provider.js";
/** Integração inexistente ou sem acesso: a 404 do app (`slots.notFound`) ou a mensagem padrão. */
export function IntegrationNotFound() {
    const { slots } = useIntegrationsContext();
    if (slots.notFound)
        return _jsx(_Fragment, { children: slots.notFound });
    return _jsx("p", { className: "rounded-lg border border-destructive p-6 text-destructive", children: "Integra\u00E7\u00E3o n\u00E3o encontrada ou sem acesso." });
}
