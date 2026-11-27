import type { CronJobConfig } from "../core/crons"
import type { IntegrationDefinition } from "../core/definition"
import type { IntegrationAction, IntegrationsActor } from "./runtime"
import type { IntegrationTester } from "./tester"

/**
 * Contrato de adaptador — parte de SERVIDOR. Liga-se à definição pura pelo `id` (ou pelo `kind`,
 * nas integrações criadas em tempo de execução) e só declara o que é da integração: nada de página,
 * rota genérica ou validação reimplementada.
 */

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

export interface IntegrationRouteContext {
    /** Parâmetros do caminho (`:id` → `params.id`). */
    params: Record<string, string>
    actor: IntegrationsActor
    request: Request
}

/**
 * Rota própria de uma integração. `mount` é o ponto de montagem no app (padrão: `integrations`,
 * servido em `/api/integrations/<path>`); `path` aceita segmentos `:param`.
 */
export interface IntegrationRoute {
    readonly method: HttpMethod
    readonly path: string
    readonly mount?: string
    /** Ação conferida pelo `authorize` do app antes do handler (padrão: `view` em GET, `edit` nas demais). */
    readonly action?: IntegrationAction
    /** A rota é autenticada só pelo próprio handler (ex.: webhook, token de sistema). */
    readonly public?: boolean
    handler(context: IntegrationRouteContext): Promise<Response> | Response
}

export type InternalJobRunner = (job: CronJobConfig) => Promise<string | void>

export interface ExplorerAuthorizer<Values = Record<string, unknown>> {
    /** Cabeçalhos de autenticação, ou `null` se faltar credencial. */
    authorize(values: Values): Record<string, string> | null | Promise<Record<string, string> | null>
    /** Aceita o `Authorization` informado no explorador (só para a origem do adaptador). */
    clientAuthorization?: boolean
}

export interface IntegrationServerAdapter<Values = Record<string, unknown>> {
    readonly id?: string
    readonly kind?: string
    readonly tester?: IntegrationTester
    readonly explorer?: ExplorerAuthorizer<Values>
    /** Ajusta os valores resolvidos (ex.: Crons completa as rotinas nativas que faltam). */
    resolveValues?(values: Record<string, unknown>): Record<string, unknown>
    /** Integração ativável: chamada quando `active` passa de desligado para ligado (depois de gravar e auditar). */
    onEnable?(actorId: string): Promise<void>
    /** Executores das rotinas internas declaradas em `cronJobs` da definição. */
    readonly jobs?: Readonly<Record<string, InternalJobRunner>>
    readonly routes?: readonly IntegrationRoute[]
    /** Integrações-filhas criadas em tempo de execução (ex.: provedores customizados). */
    dynamicChildren?(): Promise<IntegrationDefinition[]>
    /** Ids que os filhos dinâmicos podem ter (ex.: `/^ai_custom_/`): um id fora do padrão nem consulta a lista. */
    dynamicIdPattern?: RegExp
}

export function defineIntegrationServer<Values = Record<string, unknown>>(adapter: IntegrationServerAdapter<Values>): IntegrationServerAdapter<Values> {
    return adapter
}

/** Acrescenta rotas, rotinas e ganchos a um adaptador existente (ex.: abas do GitHub no Opex), sem copiá-lo. */
export function extendIntegrationServer<Values>(
    adapter: IntegrationServerAdapter<Values>,
    extension: Omit<IntegrationServerAdapter<Values>, "id" | "kind">,
): IntegrationServerAdapter<Values> {
    return {
        ...adapter,
        ...extension,
        jobs: { ...(adapter.jobs ?? {}), ...(extension.jobs ?? {}) },
        routes: [...(adapter.routes ?? []), ...(extension.routes ?? [])],
        onEnable:
            adapter.onEnable && extension.onEnable
                ? async (actorId) => {
                      await adapter.onEnable!(actorId)
                      await extension.onEnable!(actorId)
                  }
                : (extension.onEnable ?? adapter.onEnable),
    }
}
