import type { AiApiKeyProviderId } from "./features/ai/api-keys"
import type { IaModels } from "./models"
import type { AiCustomProviderUsage } from "./custom/pure"

/**
 * Ganchos de servidor do subpath `/ia`, registrados pelo app ao montar o runtime (ex.: o Opex
 * sincroniza a chave principal com o Engramind quando ela muda).
 */
export interface IaServerHooks {
    /** A chave principal de um provedor mudou (depois de gravada e auditada, fora da resposta). */
    onPrimaryKeyChanged?(provider: AiApiKeyProviderId, integrationId: string): Promise<void>
    /** Troca modelos dos dados de IA (padrão: os modelos Mongoose da biblioteca; ver `iaModels`). */
    models?: Partial<IaModels>
    /**
     * Onde um provedor customizado (`custom-<slug>`) é usado nas configurações do app (features, agentes, reservas):
     * a confirmação da exclusão lista esses usos (OPE-230, D4). Sem o gancho, a lista vem vazia.
     */
    customProviderUsages?(providerId: `custom-${string}`): Promise<AiCustomProviderUsage[]>
}

let hooks: IaServerHooks = {}

export function configureIaServer(next: IaServerHooks): void {
    hooks = next
}

export function iaServerHooks(): IaServerHooks {
    return hooks
}
