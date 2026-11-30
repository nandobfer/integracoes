import { z, type ZodRawShape, type ZodType } from "zod"
import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"

/**
 * Integração "Planos" (subpath `/planos`) — parte PURA: a definição, as regras da lista de planos (ordem = ordem de
 * exibição; ao menos um plano, exatamente um padrão ativo, no máximo um em destaque e sem id repetido), o schema da
 * gravação (montado com o schema de UM plano e os campos extras do app), os DTOs e as funções da lista. Os campos de
 * cada plano (preços, benefícios…), o armazenamento e o que acontece depois de salvar são do app.
 */

export const PLANOS_INTEGRATION_ID = "planos"
/** Evento no canal `private-integration-planos` (payload `{ version }`). */
export const PLANS_UPDATED_EVENT = "plans-updated"
export const PLANS_CONFLICT_MESSAGE = "Os planos foram alterados por outra pessoa. Recarregue e revise antes de salvar."
export const PLAN_DEFAULT_LOCKED_MESSAGE = "O plano padrão não pode ser excluído nem desativado. Marque outro plano como padrão antes."

/** O que a lista precisa de cada plano (o resto dos campos é do app). */
export interface PlanBase {
    id: string
    nome: string
    destaque: boolean
    padrao: boolean
    ativo: boolean
}

/** Planos (na ordem de exibição), a versão otimista e os campos extras do app (ex.: limiares, textos). */
export type PlansSettingsDto<P extends PlanBase = PlanBase, E extends object = Record<string, unknown>> = { planos: P[]; version: number } & E

/** Lista inteira, na ordem de exibição: ao menos um plano, exatamente um padrão (ativo) e no máximo um em destaque. */
export function plansListSchemaFor<P extends ZodType<PlanBase>>(plan: P) {
    return z
        .array(plan)
        .min(1, "Cadastre ao menos um plano")
        .refine((planos) => planos.filter((plano) => plano.destaque).length <= 1, "Só um plano pode ter o selo \"Mais escolhido\"")
        .refine((planos) => new Set(planos.map((plano) => plano.id)).size === planos.length, "Planos repetidos")
        .refine((planos) => planos.filter((plano) => plano.padrao).length === 1, "Marque exatamente um plano como padrão")
        .refine((planos) => planos.every((plano) => !plano.padrao || plano.ativo), "O plano padrão precisa estar ativo")
}

/** Gravação da lista inteira: os planos, os campos extras do app e a versão lida (409 se outra pessoa salvou antes). */
export function plansUpdateSchemaFor<P extends ZodType<PlanBase>, E extends ZodRawShape>(options: { plan: P; extras: E }) {
    return z.strictObject({
        planos: plansListSchemaFor(options.plan),
        ...options.extras,
        version: z.number().int().min(0),
    })
}

/** Grava o plano na lista (substitui pelo id ou acrescenta no fim). Com selo ou padrão, eles saem dos demais. */
export function upsertPlan<P extends PlanBase>(list: readonly P[], plan: P): P[] {
    const exists = list.some((item) => item.id === plan.id)
    const next = exists ? list.map((item) => (item.id === plan.id ? plan : item)) : [...list, plan]
    return next.map((item) => (item.id === plan.id ? item : { ...item, destaque: plan.destaque ? false : item.destaque, padrao: plan.padrao ? false : item.padrao }))
}

/** Reordena pela lista de ids vinda do arrastar. */
export function reorderPlans<P extends PlanBase>(list: readonly P[], ids: readonly string[]): P[] {
    const byId = new Map(list.map((item) => [item.id, item]))
    return ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []))
}

export function planosIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineLibraryIntegration({
        id: PLANOS_INTEGRATION_ID,
        name: "Planos",
        description: "Planos, preços e benefícios exibidos na página de apresentação",
        streamsDebugOverPusher: true,
        publicFields: [],
        secretFields: [],
        ...overrides,
    })
}
