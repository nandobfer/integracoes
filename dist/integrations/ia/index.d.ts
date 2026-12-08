import type { CronJobDeclaration } from "../../core/crons";
import { type IntegrationDefinition, type IntegrationPermissions } from "../../core/definition";
import type { PublicFieldDef, SecretFieldDef } from "../../core/fields";
/**
 * IA (subpath `/ia`) — parte PURA (OPE-230): duas integrações-mãe.
 * - "Provedores de IA" (`ai_providers`, caminho `provedores-ia`): os provedores fixos (filhos, com caminho
 *   `provedores-ia/<provedor>`), os customizados (criados em tempo de execução, `custom/pure.ts`) e as rotinas do custo
 *   e das assinaturas. Os caminhos antigos `ia/<provedor>` redirecionam.
 * - "Agentes" (`ai`, caminho `ia`): as features/agentes do app que usam IA (as abas vêm do app).
 * Mais as fontes de custo `fx_ptax` e `models_dev`.
 */
export * from "./constants";
export * from "./config";
export * from "./values";
export * from "./ai/providers";
export * from "./ai/schemas";
export * from "./custom/pure";
export { AI_API_KEY_PROVIDER_IDS, AI_BILLING_PROVIDER_IDS, hasKeyBilling, isAiApiKeyProviderId, type AiApiKeyProviderId, type AiApiKeyDto } from "./features/ai/api-keys";
export { AI_PROVIDER_KEYS_UPDATED_EVENT } from "./features/ai/api-keys";
export { AI_CONSUMPTION_UPDATED_EVENT } from "./ai/consumption-events";
export declare const OPENCODE_GO_USAGE_JOB_ID = "opencode-go-usage-refresh";
export declare const COMMAND_CODE_USAGE_JOB_ID = "command-code-usage-refresh";
export { FX_PTAX_JOB_ID } from "../fx-ptax";
export declare const AI_SUBSCRIPTION_DAYS_JOB_ID = "ai-subscription-days";
export interface AiIntegrationsOptions {
    /** Campos e segredos extras do OpenCode de sessão (ex.: SSH e quota no Opex). */
    opencode?: {
        publicFields?: readonly PublicFieldDef[];
        secretFields?: readonly SecretFieldDef[];
        sessionsDirectoryPlaceholder?: string;
    };
    /**
     * Permissões (chaves opacas do app) da integração "Provedores de IA" e dos provedores filhos. Opcional (decisão do
     * dono na OPE-230, D1): o Opex não tem perfis e não injeta nada; o Zaturno liga as chaves do Perfix.
     */
    providersPermissions?: IntegrationPermissions;
    /** Hub "Agentes": nome, descrição e permissões próprias (independentes das dos provedores). */
    agentsHub?: {
        name?: string;
        description?: string;
        permissions?: IntegrationPermissions;
    };
}
/** Definições da IA: os dois hubs e os provedores fixos (filhos de "Provedores de IA"). */
export interface AiIntegrations {
    providersHub: IntegrationDefinition;
    agentsHub: IntegrationDefinition;
    providers: IntegrationDefinition[];
}
/** Rotinas do custo de IA e da leitura das assinaturas (aparecem em Crons). */
export declare const AI_CRON_JOBS: readonly CronJobDeclaration[];
/** Os dois hubs e os provedores fixos. A ordem da lista de integrações é a do app (`providersHub`, `agentsHub`, `...providers`). */
export declare function aiIntegrations(options?: AiIntegrationsOptions): AiIntegrations;
/** Lista na ordem padrão: "Provedores de IA", "Agentes" e os provedores fixos (os filhos não aparecem na lista principal). */
export declare function aiIntegrationList(options?: AiIntegrationsOptions): IntegrationDefinition[];
export interface AiCostIntegrationsOptions {
    /**
     * As duas fontes viram abas da página "Provedores de IA" ("Cotação do dólar" e "Preços de modelos", OPE-263): saem da
     * lista principal e os caminhos próprios (`fx_ptax`, `models_dev`) redirecionam para
     * `provedores-ia?aba=cotacao-dolar|precos-modelos`. Ids, valores salvos e testers não mudam. Padrão: integrações
     * próprias na lista, como antes.
     */
    inProvidersHub?: boolean;
}
/** Fontes públicas do custo de IA (sem credencial): PTAX do Banco Central e preços do models.dev. */
export declare function aiCostIntegrations(options?: AiCostIntegrationsOptions): IntegrationDefinition[];
