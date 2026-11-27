"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Loader2 } from "lucide-react";
import { useIntegrations } from "../hooks/useIntegrations.js";
import { useClientAdapter, useIntegrationsRegistry } from "../provider.js";
import { IntegrationDetailPage } from "./IntegrationDetailPage.js";
import { IntegrationList } from "./IntegrationList.js";
/**
 * Central inteira a partir do registro: a lista (`/integracoes`), a página de cada integração e as
 * páginas próprias declaradas pelos adaptadores (`pages`). O app monta UMA página catch-all
 * (`/integracoes/[[...slug]]`) e, no servidor, resolve redirecionamentos e 404 com `registry.match`.
 */
export function IntegrationsCentral({ slug }) {
    const registry = useIntegrationsRegistry();
    const match = registry.match(slug);
    if (!match)
        return _jsx(NotFound, {});
    if (match.kind === "list")
        return _jsx(IntegrationList, {});
    if (match.kind === "redirect")
        return _jsx(NotFound, {});
    if (match.rest.length === 0)
        return _jsx(IntegrationDetailPage, { id: match.id });
    return _jsx(IntegrationSubPath, { id: match.id, slug: slug, rest: match.rest });
}
function matchPage(pages, rest) {
    for (const page of pages) {
        const pattern = page.path.split("/").filter(Boolean);
        if (pattern.length !== rest.length)
            continue;
        const params = {};
        let ok = true;
        for (let index = 0; index < pattern.length; index++) {
            const part = pattern[index];
            if (part.startsWith(":"))
                params[part.slice(1)] = decodeURIComponent(rest[index]);
            else if (part !== rest[index])
                ok = false;
        }
        if (ok)
            return { page, params };
    }
    return null;
}
/** Subcaminho: página própria do adaptador ou uma integração criada em tempo de execução (ex.: `ia/custom-x`). */
function IntegrationSubPath({ id, slug, rest }) {
    const registry = useIntegrationsRegistry();
    const adapter = useClientAdapter(registry.get(id));
    const found = adapter?.pages ? matchPage(adapter.pages, rest) : null;
    const list = useIntegrations();
    if (found) {
        const Page = found.page.component;
        return _jsx(Page, { params: found.params, rest: rest });
    }
    const path = `${registry.basePath}/${slug.join("/")}`;
    const dynamic = list.data?.find((item) => item.path === path);
    if (dynamic)
        return _jsx(IntegrationDetailPage, { id: dynamic.id });
    if (list.isLoading) {
        return (_jsxs("div", { className: "flex min-h-[50vh] items-center justify-center", role: "status", children: [_jsx(Loader2, { className: "h-8 w-8 animate-spin text-muted-foreground" }), _jsx("span", { className: "sr-only", children: "Carregando integra\u00E7\u00E3o..." })] }));
    }
    return _jsx(NotFound, {});
}
function NotFound() {
    return _jsx("p", { className: "rounded-lg border border-destructive p-6 text-destructive", children: "Integra\u00E7\u00E3o n\u00E3o encontrada ou sem acesso." });
}
