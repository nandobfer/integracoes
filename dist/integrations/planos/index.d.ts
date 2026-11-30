import { z, type ZodRawShape, type ZodType } from "zod";
import { type IntegrationDefinition } from "../../core/definition";
/**
 * Integração "Planos" (subpath `/planos`) — parte PURA: a definição, as regras da lista de planos (ordem = ordem de
 * exibição; ao menos um plano, exatamente um padrão ativo, no máximo um em destaque e sem id repetido), o schema da
 * gravação (montado com o schema de UM plano e os campos extras do app), os DTOs e as funções da lista. Os campos de
 * cada plano (preços, benefícios…), o armazenamento e o que acontece depois de salvar são do app.
 */
export declare const PLANOS_INTEGRATION_ID = "planos";
/** Evento no canal `private-integration-planos` (payload `{ version }`). */
export declare const PLANS_UPDATED_EVENT = "plans-updated";
export declare const PLANS_CONFLICT_MESSAGE = "Os planos foram alterados por outra pessoa. Recarregue e revise antes de salvar.";
export declare const PLAN_DEFAULT_LOCKED_MESSAGE = "O plano padr\u00E3o n\u00E3o pode ser exclu\u00EDdo nem desativado. Marque outro plano como padr\u00E3o antes.";
/** O que a lista precisa de cada plano (o resto dos campos é do app). */
export interface PlanBase {
    id: string;
    nome: string;
    destaque: boolean;
    padrao: boolean;
    ativo: boolean;
}
/** Planos (na ordem de exibição), a versão otimista e os campos extras do app (ex.: limiares, textos). */
export type PlansSettingsDto<P extends PlanBase = PlanBase, E extends object = Record<string, unknown>> = {
    planos: P[];
    version: number;
} & E;
/** Lista inteira, na ordem de exibição: ao menos um plano, exatamente um padrão (ativo) e no máximo um em destaque. */
export declare function plansListSchemaFor<P extends ZodType<PlanBase>>(plan: P): z.ZodArray<P>;
/** Gravação da lista inteira: os planos, os campos extras do app e a versão lida (409 se outra pessoa salvou antes). */
export declare function plansUpdateSchemaFor<P extends ZodType<PlanBase>, E extends ZodRawShape>(options: {
    plan: P;
    extras: E;
}): z.ZodObject<{
    planos: z.ZodArray<P>;
} & E & {
    version: z.ZodNumber;
} extends infer T ? { -readonly [P_1 in keyof T]: T[P_1]; } : never, z.core.$strict>;
/** Grava o plano na lista (substitui pelo id ou acrescenta no fim). Com selo ou padrão, eles saem dos demais. */
export declare function upsertPlan<P extends PlanBase>(list: readonly P[], plan: P): P[];
/** Reordena pela lista de ids vinda do arrastar. */
export declare function reorderPlans<P extends PlanBase>(list: readonly P[], ids: readonly string[]): P[];
export declare function planosIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
