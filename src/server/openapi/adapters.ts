import { EXPLORER_INTERNAL_BASE_URL } from "../../core/definition"
import { getInternalBaseUrl } from "../config"
import { requireDefinition, serverAdapterFor } from "../registry-runtime"

/**
 * Explorador: URL base das chamadas e cabeçalhos de autenticação montados SEMPRE no servidor, com
 * as credenciais da integração (`explorer` da parte de servidor do adaptador). O navegador nunca
 * recebe nenhum valor — só o resumo `authLabel` da definição.
 */

export interface ResolvedExplorerTarget {
    /** URL base das execuções (sem barra final), ou `null` para seguir a especificação. */
    baseUrl: string | null
    /** Cabeçalhos a injetar; vazio sem adaptador ou sem credencial. */
    authHeaders: Record<string, string>
    /** Há adaptador declarado. */
    hasAdapter: boolean
    /** Adaptador com todas as credenciais. */
    authReady: boolean
    /** O `Authorization` do explorador é repassado (adaptador sem credencial própria). */
    clientAuthorization: boolean
}

function trimSlash(url: string): string {
    return url.replace(/\/+$/, "")
}

export async function resolveExplorerTarget(id: string, values: Record<string, unknown>): Promise<ResolvedExplorerTarget> {
    const def = await requireDefinition(id)
    const adapter = serverAdapterFor(def)?.explorer
    if (!def.explorer || !adapter) return { baseUrl: null, authHeaders: {}, hasAdapter: false, authReady: false, clientAuthorization: false }

    let baseUrl: string | null
    if (def.explorer.baseUrlField === EXPLORER_INTERNAL_BASE_URL) {
        baseUrl = await getInternalBaseUrl()
    } else {
        const raw = values[def.explorer.baseUrlField]
        baseUrl = typeof raw === "string" && raw.trim() ? trimSlash(raw.trim()) : null
        if (baseUrl && def.explorer.originOnly) {
            try {
                baseUrl = new URL(baseUrl).origin
            } catch {
                baseUrl = null
            }
        }
    }
    const authHeaders = (await adapter.authorize(values)) ?? {}
    return { baseUrl, authHeaders, hasAdapter: true, authReady: Object.keys(authHeaders).length > 0, clientAuthorization: adapter.clientAuthorization === true }
}

