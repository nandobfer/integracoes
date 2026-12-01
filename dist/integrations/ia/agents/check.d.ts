import { type AiAgentCheck, type AiFallbackChoice, type AiProviderSettings } from "./server";
/**
 * Disponibilidade de um agente para o teste do hub "Agentes" (SOMENTE servidor): ligado, provedor e modelo escolhidos,
 * provedor respondendo agora e modelo, variante e reservas no catálogo do provedor. Lida na hora do teste.
 */
export declare function agentCheck(settings: Omit<AiProviderSettings, "provider"> & {
    provider: string | null;
    fallbacks: readonly AiFallbackChoice[];
}, label: string): Promise<AiAgentCheck>;
