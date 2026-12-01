import type { AiProviderId } from "../ai/providers"
import { agentAvailability, assertAgentCatalog, type AiAgentCheck, type AiFallbackChoice, type AiProviderSettings } from "./server"

/**
 * Disponibilidade de um agente para o teste do hub "Agentes" (SOMENTE servidor): ligado, provedor e modelo escolhidos,
 * provedor respondendo agora e modelo, variante e reservas no catálogo do provedor. Lida na hora do teste.
 */
export async function agentCheck(settings: Omit<AiProviderSettings, "provider"> & { provider: string | null; fallbacks: readonly AiFallbackChoice[] }, label: string): Promise<AiAgentCheck> {
    const providerSettings: AiProviderSettings = { ...settings, provider: settings.provider as AiProviderId | null }
    let availability = await agentAvailability(providerSettings, label)
    if (settings.enabled && availability.available) {
        try {
            await assertAgentCatalog(providerSettings, settings.fallbacks)
        } catch (error) {
            availability = { available: false, reason: error instanceof Error ? error.message : "Modelo indisponível no provedor" }
        }
    }
    return { label, enabled: settings.enabled, availability }
}
