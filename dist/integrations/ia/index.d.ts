import type { CronJobDeclaration } from "../../core/crons";
import { type IntegrationDefinition } from "../../core/definition";
import type { PublicFieldDef, SecretFieldDef } from "../../core/fields";
/**
 * Integração "Inteligência Artificial" (subpath `/ia`) — parte PURA: o hub `ai`, os provedores
 * fixos (filhos do hub, com caminho `ia/<provedor>`), as fontes de custo `fx_ptax` e `models_dev` e as
 * rotinas do custo e das assinaturas. Os provedores customizados entram em tempo de execução
 * (`custom/pure.ts`).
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
export declare const AI_HUB_ID = "ai";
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
    /** Descrição do hub na lista de integrações. */
    hubDescription?: string;
}
/** Rotinas do custo de IA e da leitura das assinaturas (aparecem em Crons). */
export declare const AI_CRON_JOBS: readonly CronJobDeclaration[];
/** Hub, provedores fixos e fontes de custo, na ordem da lista. */
export declare function aiIntegrations(options?: AiIntegrationsOptions): IntegrationDefinition[];
/** Fontes públicas do custo de IA (sem credencial): PTAX do Banco Central e preços do models.dev (integrações próprias). */
export declare function aiCostIntegrations(): IntegrationDefinition[];
