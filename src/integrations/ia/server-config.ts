import type { AiApiKeyProviderId } from "./features/ai/api-keys"
import type { IaModels } from "./models"

/**
 * Ganchos de servidor do subpath `/ia`, registrados pelo app ao montar o runtime (ex.: o Opex
 * sincroniza a chave principal com o Engramind quando ela muda).
 */
export interface IaServerHooks {
    /** A chave principal de um provedor mudou (depois de gravada e auditada, fora da resposta). */
    onPrimaryKeyChanged?(provider: AiApiKeyProviderId, integrationId: string): Promise<void>
    /** Troca modelos dos dados de IA (padrão: os modelos Mongoose da biblioteca; ver `iaModels`). */
    models?: Partial<IaModels>
}

let hooks: IaServerHooks = {}

export function configureIaServer(next: IaServerHooks): void {
    hooks = next
}

export function iaServerHooks(): IaServerHooks {
    return hooks
}
