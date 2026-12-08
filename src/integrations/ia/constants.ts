/** Endereços padrão das integrações de IA (módulo puro). */
export const OPENCODE_DEFAULT_URL = "http://127.0.0.1:4096"
export { FX_PTAX_DEFAULT_URL } from "../fx-ptax"
export { MODELS_DEV_DEFAULT_CATALOG_URL } from "../models-dev"

/**
 * Integrações-mãe da IA (OPE-230): "Provedores de IA" (`ai_providers`, os provedores e o core de geração) e
 * "Agentes" (`ai`, as features/agentes do app que usam IA). O id `ai` continua o do hub dos agentes (dados,
 * canais e deep links `/integracoes/ia?aba=` intactos); os provedores mantêm os ids `ai_*` e só mudam de mãe.
 */
export const AI_HUB_ID = "ai"
export const AI_AGENTS_HUB_ID = AI_HUB_ID
export const AI_PROVIDERS_HUB_ID = "ai_providers"
/** Caminho do hub dos agentes (`/integracoes/ia`). */
export const AI_AGENTS_PATH = "ia"
/** Caminho do hub dos provedores (`/integracoes/provedores-ia`); cada provedor fica em `provedores-ia/<provedor>`. */
export const AI_PROVIDERS_PATH = "provedores-ia"
/** Abas de "Provedores de IA" que hospedam as fontes de custo (`aiCostIntegrations({ inProvidersHub: true })`, OPE-263). */
export const AI_PROVIDERS_LIST_TAB_ID = "provedores"
export const AI_FX_PTAX_TAB_ID = "cotacao-dolar"
export const AI_MODELS_DEV_TAB_ID = "precos-modelos"
/** Caminho relativo da página de um provedor (`opencode`, `gemini`, `custom-<slug>`...). */
export const aiProviderPagePath = (slug: string): string => `${AI_PROVIDERS_PATH}/${slug}`
/** Caminho antigo (antes da OPE-230) da página de um provedor, que redireciona para o novo. */
export const legacyAiProviderPagePath = (slug: string): string => `${AI_AGENTS_PATH}/${slug}`
/** Onde o usuário configura um provedor (mensagens acionáveis). */
export const aiProviderSettingsLabel = (providerName: string): string => `Integrações › Provedores de IA › ${providerName}`
