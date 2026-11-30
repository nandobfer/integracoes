import type { ZodType } from "zod"
import { integrationDebugChannel } from "../../core/definition"
import { defineIntegrationServer, type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter"
import { hasRuntime, runtime } from "../../server/runtime"
import { DomainError, okResponse, parseBody, recordAudit, route } from "../../server/services"
import type { IntegrationTester } from "../../server/tester"
import { moduleLogger, type ModuleFallbackLogger } from "../shared/module-log"
import { PLANOS_INTEGRATION_ID, PLANS_CONFLICT_MESSAGE, PLANS_UPDATED_EVENT, type PlanBase, type PlansSettingsDto } from "./index"

/**
 * Servidor dos Planos: leitura da lista (com os campos extras do app), gravação da lista inteira com versão otimista
 * (409 `VERSION_CONFLICT` quando outra pessoa salvou antes), auditoria antes/depois, aviso em tempo real e a lista
 * pública (só os ativos, na ordem), que NUNCA lança. O app injeta o armazenamento — onde ficam a conversão do formato
 * antigo e o que mais precisar ser conciliado na gravação — e o que acontece depois de salvar.
 */

/** Estado normalizado dos planos: a lista, a versão e os campos extras do app (já com os padrões). */
export interface PlansState<P extends PlanBase = PlanBase> {
    planos: P[]
    version: number
    extras: Record<string, unknown>
}

export interface PlansStore<P extends PlanBase = PlanBase> {
    /** Estado atual (sem documento: lista vazia, versão 0 e os extras padrão). */
    read(): Promise<PlansState<P>>
    /**
     * Grava a lista inteira se a versão gravada ainda é `version` (incrementando-a). `applied: false` = outra pessoa
     * salvou antes (409). `before` é o estado relido na gravação, normalizado. Extras `undefined` mantêm o gravado.
     */
    write(next: { planos: P[]; extras: Record<string, unknown>; version: number }, actorId: string): Promise<{ applied: boolean; before: PlansState<P> }>
}

export interface PlanosServerTexts {
    /** Teste: o plano padrão (ex.: "Plano padrão: Pro"). */
    defaultPlan?(nome: string): string
    /** Teste: sem plano padrão. */
    noDefaultPlan?: string
}

export interface PlanosServerOptions<P extends PlanBase = PlanBase> {
    store: PlansStore<P>
    /** Schema da gravação (`plansUpdateSchemaFor({ plan, extras })`), o mesmo da tela. */
    updateSchema: ZodType
    /** Depois de salvar (ex.: aplicar a troca do plano padrão). Falha só vai para o log: a gravação já valeu. */
    onChanged?(before: P[], after: P[], actorId: string): Promise<void> | void
    /** O que a página pública mostra de cada plano (padrão: sem `ativo` e `padrao`). */
    toPublic?(plan: P): unknown
    /** Auditoria (padrão: entidade `Planos`, id `global`). */
    auditEntity?: string
    auditEntityId?: string
    texts?: PlanosServerTexts
    logger?: ModuleFallbackLogger
}

let configured: PlanosServerOptions | null = null

/** Registra as opções do módulo (o adaptador `planosServer` também registra). A lista pública não precisa da central. */
export function configurePlanosServer<P extends PlanBase>(options: PlanosServerOptions<P>): void {
    configured = options as unknown as PlanosServerOptions
}

function options(): PlanosServerOptions {
    if (!configured) throw new Error("@nandobfer/integracoes/planos: registre configurePlanosServer({ ... }) ou planosServer({ ... })")
    return configured
}

const log = () => moduleLogger({ module: "plans" }, configured?.logger)

const toDto = (state: PlansState): PlansSettingsDto => ({ planos: state.planos, ...state.extras, version: state.version })

export async function getPlansSettings<P extends PlanBase = PlanBase, E extends object = Record<string, unknown>>(): Promise<PlansSettingsDto<P, E>> {
    return toDto(await options().store.read()) as PlansSettingsDto<P, E>
}

function defaultPublic(plan: PlanBase): unknown {
    const { ativo: _ativo, padrao: _padrao, ...rest } = plan
    void _ativo
    void _padrao
    return rest
}

/** Planos ativos, na ordem salva, para a página pública. Nunca lança: banco fora do ar = seção Planos oculta. */
export async function getPublicPlans<T = unknown>(): Promise<T[]> {
    try {
        const app = options()
        const { planos } = await app.store.read()
        return planos.filter((plan) => plan.ativo).map((plan) => (app.toPublic ?? defaultPublic)(plan) as T)
    } catch (error) {
        log().warn({ err: error instanceof Error ? error.message : error }, "[plans] Planos indisponíveis; a seção Planos fica oculta")
        return []
    }
}

/** Troca a lista inteira e os extras. Versão otimista: 409 quando outra pessoa salvou antes. Publica só quando gravou. */
export async function updatePlans<P extends PlanBase = PlanBase>(input: { planos: P[]; version: number } & Record<string, unknown>, actorId: string): Promise<PlansSettingsDto<P>> {
    const app = options()
    const { planos, version: expected, ...extras } = input
    const { applied, before } = await app.store.write({ planos, extras, version: expected }, actorId)
    if (!applied) throw new DomainError(409, PLANS_CONFLICT_MESSAGE, "VERSION_CONFLICT")
    const defined = Object.fromEntries(Object.entries(extras).filter(([, value]) => value !== undefined))
    const nextExtras = { ...before.extras, ...defined }
    const version = before.version + 1
    await recordAudit({
        userId: actorId,
        entidade: app.auditEntity ?? "Planos",
        entidadeId: app.auditEntityId ?? "global",
        acao: "ATUALIZAR",
        antes: { planos: before.planos, ...before.extras },
        depois: { planos, ...nextExtras },
    })
    log().info({ by: actorId, planos: planos.length }, "[plans] Planos atualizados")
    try {
        await app.onChanged?.(before.planos, planos, actorId)
    } catch (error) {
        log().error({ err: error instanceof Error ? error.message : error }, "[plans] Falha ao aplicar a mudança dos planos")
    }
    try {
        if (hasRuntime()) await runtime().realtime?.trigger(integrationDebugChannel(PLANOS_INTEGRATION_ID), PLANS_UPDATED_EVENT, { version })
    } catch (error) {
        log().warn({ err: error }, "[plans] Falha ao avisar a mudança dos planos em tempo real")
    }
    return { planos, ...nextExtras, version } as PlansSettingsDto<P>
}

export const testPlanos: IntegrationTester = async ({ emit }) => {
    const texts = options().texts ?? {}
    const { planos } = await options().store.read()
    const ativos = planos.filter((plano) => plano.ativo).length
    emit("success", planos.length ? `${planos.length} plano(s) cadastrado(s), ${ativos} ativo(s) na página inicial` : "Nenhum plano cadastrado: a seção Planos não aparece na página inicial")
    const padrao = planos.find((plano) => plano.padrao)
    if (planos.length) emit(padrao ? "success" : "warn", padrao ? (texts.defaultPlan?.(padrao.nome) ?? `Plano padrão: ${padrao.nome}`) : (texts.noDefaultPlan ?? "Nenhum plano padrão"))
    return "Planos carregados"
}

/** Rotas da integração (`/api/integrations/planos/settings`). Ver exige `view`; salvar, `edit`. */
export function planosRoutes(): IntegrationRoute[] {
    return [
        route("GET", "planos/settings", async () => okResponse(await getPlansSettings())),
        route("PUT", "planos/settings", async ({ request, actor }) => {
            const body = await parseBody(request, options().updateSchema)
            if (!body.ok) return body.response
            return okResponse(await updatePlans(body.data as { planos: PlanBase[]; version: number }, actor.id))
        }),
    ]
}

export function planosServer<P extends PlanBase>(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & PlanosServerOptions<P>): IntegrationServerAdapter {
    const { store, updateSchema, onChanged, toPublic, auditEntity, auditEntityId, texts, logger, ...rest } = extension
    configurePlanosServer<P>({ store, updateSchema, onChanged, toPublic, auditEntity, auditEntityId, texts, logger })
    return defineIntegrationServer({ id: PLANOS_INTEGRATION_ID, tester: testPlanos, ...rest, routes: [...planosRoutes(), ...(rest.routes ?? [])] })
}
