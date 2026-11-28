"use client"

import { Loader2 } from "lucide-react"
import type { IntegrationClientPage } from "../adapter"
import { useIntegrations } from "../hooks/useIntegrations"
import { useClientAdapter, useIntegrationsContext, useIntegrationsRegistry } from "../provider"

export { IntegrationNotFound }
import { IntegrationDetailPage } from "./IntegrationDetailPage"
import { IntegrationNotFound } from "./IntegrationNotFound"
import { IntegrationList } from "./IntegrationList"

/**
 * Central inteira a partir do registro: a lista (`/integracoes`), a página de cada integração e as
 * páginas próprias declaradas pelos adaptadores (`pages`). O app monta UMA página catch-all
 * (`/integracoes/[[...slug]]`) e, no servidor, resolve redirecionamentos e 404 com `registry.match`.
 */
export function IntegrationsCentral({ slug }: { slug: readonly string[] }) {
    const registry = useIntegrationsRegistry()
    const match = registry.match(slug)
    if (!match) return <NotFound />
    if (match.kind === "list") return <IntegrationList />
    if (match.kind === "redirect") return <NotFound />
    if (match.rest.length === 0) return <IntegrationDetailPage id={match.id} />
    return <IntegrationSubPath id={match.id} slug={slug} rest={match.rest} />
}

function matchPage(pages: readonly IntegrationClientPage[], rest: readonly string[]): { page: IntegrationClientPage; params: Record<string, string> } | null {
    for (const page of pages) {
        const pattern = page.path.split("/").filter(Boolean)
        if (pattern.length !== rest.length) continue
        const params: Record<string, string> = {}
        let ok = true
        for (let index = 0; index < pattern.length; index++) {
            const part = pattern[index]!
            if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(rest[index]!)
            else if (part !== rest[index]) ok = false
        }
        if (ok) return { page, params }
    }
    return null
}

/** Subcaminho: página própria do adaptador ou uma integração criada em tempo de execução (ex.: `ia/custom-x`). */
function IntegrationSubPath({ id, slug, rest }: { id: string; slug: readonly string[]; rest: string[] }) {
    const { registry, tabRoute } = useIntegrationsContext()
    const adapter = useClientAdapter(registry.get(id))
    const found = adapter?.pages ? matchPage(adapter.pages, rest) : null
    const list = useIntegrations()
    if (found) {
        const Page = found.page.component
        return <Page params={found.params} rest={rest} />
    }
    const path = `${registry.basePath}/${slug.join("/")}`
    // Com abas no caminho, a integração dinâmica pode vir seguida da própria aba (`ia/custom-x/modelos`): vale a mais longa.
    const dynamic =
        list.data?.find((item) => item.path === path) ??
        (tabRoute ? list.data?.filter((item) => item.id !== id && path.startsWith(`${item.path}/`)).sort((a, b) => b.path.length - a.path.length)[0] : undefined)
    if (dynamic) return <IntegrationDetailPage id={dynamic.id} />
    // Abas no caminho (roteador do app): o subcaminho é a aba da própria integração, que o editor lê.
    if (tabRoute && !list.isLoading) return <IntegrationDetailPage id={id} />
    if (list.isLoading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center" role="status">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <span className="sr-only">Carregando integração...</span>
            </div>
        )
    }
    return <NotFound />
}

const NotFound = IntegrationNotFound
