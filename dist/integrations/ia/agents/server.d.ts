import type { ZodType } from "zod";
import { type IntegrationTester } from "../../../server/tester";
import { type AiProviderId } from "../ai/providers";
/**
 * Core de agentes — SOMENTE servidor (OPE-230): configuração salva de cada agente/feature (`ai_feature_settings`),
 * disponibilidade (provedor configurado e conectado na hora), conferência do catálogo ao salvar e o teste do hub
 * "Agentes". O schema e os valores iniciais de cada agente vêm do app.
 */
export * from "./index";
/** Campos de provedor comuns às features de IA. */
export interface AiProviderSettings {
    enabled: boolean;
    provider: AiProviderId | null;
    model: string | null;
    agent: string | null;
    variant: string | null;
    temperature: number | null;
    maxOutputTokens: number | null;
}
export interface AiAgentAvailability {
    available: boolean;
    reason: string | null;
}
export interface LoadedAgentSettings<T> {
    settings: T;
    /** Sem configuração salva (ou inválida): valores iniciais. */
    isDefault: boolean;
    updatedAt: Date | null;
}
/** Configuração salva (validada pelo schema do app); inválida ou ausente cai nos valores iniciais. */
export declare function loadAgentSettings<T>(feature: string, schema: ZodType<T>, defaults: T): Promise<LoadedAgentSettings<T>>;
/** Grava a configuração (upsert no mesmo documento), audita (`FeatureIA`) e avisa o app (`ai-feature-updated`). */
export declare function persistAgentSettings<T>(feature: string, next: T, actorId: string, before: {
    isDefault: boolean;
    settings: T;
}): Promise<void>;
/** Pode ser usada agora? Sem `available`, `reason` explica (botão desabilitado com o motivo). */
export declare function agentAvailability(settings: Pick<AiProviderSettings, "enabled" | "provider" | "model">, featureLabel: string): Promise<AiAgentAvailability>;
/** Reserva conferida no catálogo do provedor principal. */
export interface AiFallbackChoice {
    model: string;
    variant?: string | null;
}
/**
 * Confere no provedor o modelo, a variante e o agente escolhidos e, no OpenCode, as reservas. Provedor desconectado só
 * recusa quando a feature está ligada.
 */
export declare function assertAgentCatalog(settings: AiProviderSettings, fallbacks?: readonly AiFallbackChoice[]): Promise<void>;
/** Campos que não se aplicam ao provedor escolhido são gravados vazios. */
export declare function normalizeProviderFields<T extends AiProviderSettings>(input: T): T;
/** Disponibilidade de um agente para o teste do hub. `enabled: false` fica fora da conta. */
export interface AiAgentCheck {
    label: string;
    enabled: boolean;
    availability: AiAgentAvailability;
}
/**
 * Teste do hub "Agentes" (molde do Zaturno): confere a disponibilidade de cada agente ligado. Verde com todos
 * disponíveis, amarelo com parte, erro com nenhum. Sem agente ligado, avisa em amarelo.
 */
export declare function aiAgentsTester(checks: () => Promise<readonly AiAgentCheck[]>): IntegrationTester;
