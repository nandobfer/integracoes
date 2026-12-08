import type { CronJobDeclaration } from "../../core/crons"
import { defineLibraryIntegration, extendDefinition, type IntegrationDefinition, type IntegrationPermissions } from "../../core/definition"
import type { PublicFieldDef, SecretFieldDef } from "../../core/fields"
import { DEEPSEEK_DEFAULT_HOLIDAYS_TEXT } from "./ai/pricing/deepseek"
import { AI_AGENTS_PATH, AI_FX_PTAX_TAB_ID, AI_HUB_ID, AI_MODELS_DEV_TAB_ID, AI_PROVIDERS_HUB_ID, AI_PROVIDERS_PATH, OPENCODE_DEFAULT_URL, aiProviderPagePath, legacyAiProviderPagePath } from "./constants"
import { FX_PTAX_JOB_ID, fxPtaxIntegration } from "../fx-ptax"
import { modelsDevIntegration } from "../models-dev"

/**
 * IA (subpath `/ia`) — parte PURA (OPE-230): duas integrações-mãe.
 * - "Provedores de IA" (`ai_providers`, caminho `provedores-ia`): os provedores fixos (filhos, com caminho
 *   `provedores-ia/<provedor>`), os customizados (criados em tempo de execução, `custom/pure.ts`) e as rotinas do custo
 *   e das assinaturas. Os caminhos antigos `ia/<provedor>` redirecionam.
 * - "Agentes" (`ai`, caminho `ia`): as features/agentes do app que usam IA (as abas vêm do app).
 * Mais as fontes de custo `fx_ptax` e `models_dev`.
 */

export * from "./constants"
export * from "./config"
export * from "./values"
export * from "./ai/providers"
export * from "./ai/schemas"
export * from "./custom/pure"
export { AI_API_KEY_PROVIDER_IDS, AI_BILLING_PROVIDER_IDS, hasKeyBilling, isAiApiKeyProviderId, type AiApiKeyProviderId, type AiApiKeyDto } from "./features/ai/api-keys"
export { AI_PROVIDER_KEYS_UPDATED_EVENT } from "./features/ai/api-keys"
export { AI_CONSUMPTION_UPDATED_EVENT } from "./ai/consumption-events"

export const OPENCODE_GO_USAGE_JOB_ID = "opencode-go-usage-refresh"
export const COMMAND_CODE_USAGE_JOB_ID = "command-code-usage-refresh"
export { FX_PTAX_JOB_ID } from "../fx-ptax"
export const AI_SUBSCRIPTION_DAYS_JOB_ID = "ai-subscription-days"

const keyRing = (description: string, label = "API key"): SecretFieldDef => ({ key: "apiKey", label, description, required: true, keyRing: true })

export interface AiIntegrationsOptions {
    /** Campos e segredos extras do OpenCode de sessão (ex.: SSH e quota no Opex). */
    opencode?: { publicFields?: readonly PublicFieldDef[]; secretFields?: readonly SecretFieldDef[]; sessionsDirectoryPlaceholder?: string }
    /**
     * Permissões (chaves opacas do app) da integração "Provedores de IA" e dos provedores filhos. Opcional (decisão do
     * dono na OPE-230, D1): o Opex não tem perfis e não injeta nada; o Zaturno liga as chaves do Perfix.
     */
    providersPermissions?: IntegrationPermissions
    /** Hub "Agentes": nome, descrição e permissões próprias (independentes das dos provedores). */
    agentsHub?: { name?: string; description?: string; permissions?: IntegrationPermissions }
}

/** Definições da IA: os dois hubs e os provedores fixos (filhos de "Provedores de IA"). */
export interface AiIntegrations {
    providersHub: IntegrationDefinition
    agentsHub: IntegrationDefinition
    providers: IntegrationDefinition[]
}

/** Rotinas do custo de IA e da leitura das assinaturas (aparecem em Crons). */
export const AI_CRON_JOBS: readonly CronJobDeclaration[] = [
    { job: { id: OPENCODE_GO_USAGE_JOB_ID, label: "Atualizar o consumo da assinatura OpenCode Go (Console)", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true } },
    { job: { id: COMMAND_CODE_USAGE_JOB_ID, label: "Atualizar o consumo da assinatura Command Code (API da CLI)", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true } },
    { job: { id: FX_PTAX_JOB_ID, label: "Gravar a cotação do dólar (PTAX do Banco Central)", kind: "internal", schedule: { type: "interval", minutes: 180 }, enabled: true } },
    { job: { id: AI_SUBSCRIPTION_DAYS_JOB_ID, label: "Gravar o uso diário das assinaturas de IA (rateio do custo efetivo)", kind: "internal", schedule: { type: "interval", minutes: 30 }, enabled: true } },
]

/** Provedor fixo: filho de "Provedores de IA", com a página nova e o caminho antigo redirecionando. */
function providerDefinition<const D extends Omit<IntegrationDefinition, "parent" | "path" | "legacyPaths" | "streamsDebugOverPusher">>(slug: string, definition: D, permissions: IntegrationPermissions | undefined) {
    return defineLibraryIntegration({
        ...definition,
        streamsDebugOverPusher: true,
        parent: AI_PROVIDERS_HUB_ID,
        path: aiProviderPagePath(slug),
        legacyPaths: [legacyAiProviderPagePath(slug)],
        ...(permissions ? { permissions } : {}),
    })
}

/** Os dois hubs e os provedores fixos. A ordem da lista de integrações é a do app (`providersHub`, `agentsHub`, `...providers`). */
export function aiIntegrations(options: AiIntegrationsOptions = {}): AiIntegrations {
    const permissions = options.providersPermissions
    const opencode = providerDefinition(
        "opencode",
        {
            id: "ai_opencode",
            name: "OpenCode",
            description: "Servidor OpenCode 2.x: modelos e agentes das suas contas e assinaturas",
            publicFields: [
                {
                    key: "baseUrl",
                    label: "URL do servidor",
                    description: "Endereço do opencode serve (2.x) que o servidor do app alcança. Em Docker, use o IP do host, não 127.0.0.1",
                    kind: "url",
                    placeholder: OPENCODE_DEFAULT_URL,
                    required: true,
                    urlOriginOnly: true,
                },
                {
                    key: "directory",
                    label: "Diretório das sessões",
                    description: "Pasta (na máquina do OpenCode, precisa existir) em que as sessões do app são criadas; vazio usa a do servidor",
                    kind: "text",
                    placeholder: options.opencode?.sessionsDirectoryPlaceholder ?? "/home/usuario/app-ia",
                },
            ],
            secretFields: [{ key: "password", label: "Senha do servidor", description: "OPENCODE_PASSWORD do opencode serve (usuário opencode, autenticação Basic)", required: true }],
        },
        permissions,
    )
    const providersHub = defineLibraryIntegration({
        id: AI_PROVIDERS_HUB_ID,
        name: "Provedores de IA",
        description: "Provedores de IA (OpenCode, Gemini, Anthropic, OpenAI, DeepSeek, OpenCode Go, Command Code, JEV, Vercel AI Gateway e customizados), chaves e consumo",
        path: AI_PROVIDERS_PATH,
        // Provedores customizados de antes da OPE-230 (`ia/custom-<slug>`).
        legacyPaths: [`${AI_AGENTS_PATH}/custom-*`],
        streamsDebugOverPusher: true,
        publicFields: [],
        secretFields: [],
        cronJobs: AI_CRON_JOBS,
        ...(permissions ? { permissions } : {}),
    })
    const agentsHub = defineLibraryIntegration({
        id: AI_HUB_ID,
        name: options.agentsHub?.name ?? "Agentes",
        description: options.agentsHub?.description ?? "Features e agentes do app que usam IA: provedor, modelo e reservas de cada um",
        path: AI_AGENTS_PATH,
        streamsDebugOverPusher: true,
        publicFields: [],
        secretFields: [],
        ...(options.agentsHub?.permissions ? { permissions: options.agentsHub.permissions } : {}),
    })
    const providers: IntegrationDefinition[] = [
        options.opencode
            ? extendDefinition(opencode, {
                  publicFields: [...opencode.publicFields, ...(options.opencode.publicFields ?? [])],
                  secretFields: [...opencode.secretFields, ...(options.opencode.secretFields ?? [])],
              })
            : opencode,
        providerDefinition(
            "gemini",
            {
                id: "ai_gemini",
                name: "Gemini",
                description: "Modelos Google Gemini pela API do Google AI Studio",
                publicFields: [],
                secretFields: [keyRing("Chave do Google AI Studio (aistudio.google.com/apikey); gerenciada na lista Chaves de API (várias em uso, uma principal)")],
            },
            permissions,
        ),
        providerDefinition(
            "anthropic",
            {
                id: "ai_anthropic",
                name: "Anthropic",
                description: "Modelos Claude pela API da Anthropic",
                publicFields: [],
                secretFields: [keyRing("Chave do Claude Console (platform.claude.com/settings/keys); gerenciada na lista Chaves de API (várias em uso, uma principal)")],
            },
            permissions,
        ),
        providerDefinition(
            "openai",
            {
                id: "ai_openai",
                name: "OpenAI",
                description: "Modelos GPT e da série o pela API da OpenAI",
                publicFields: [],
                secretFields: [keyRing("Chave da plataforma OpenAI (platform.openai.com/api-keys); gerenciada na lista Chaves de API (várias em uso, uma principal)")],
            },
            permissions,
        ),
        providerDefinition(
            "deepseek",
            {
                id: "ai_deepseek",
                name: "DeepSeek",
                description: "Modelos DeepSeek pela API da DeepSeek",
                publicFields: [
                    {
                        key: "offPeakHolidays",
                        label: "Feriados fora de pico",
                        description:
                            "Feriados chineses em que o dia inteiro usa a tarifa fora de pico no custo de tabela: uma data AAAA-MM-DD por linha (calendário de Pequim). Já vem com os feriados oficiais de 2026 e 2027; acrescente os anos seguintes quando o Conselho de Estado publicar",
                        kind: "textarea",
                        defaultValue: DEEPSEEK_DEFAULT_HOLIDAYS_TEXT,
                        placeholder: "2027-01-01\n2027-02-05",
                    },
                ],
                secretFields: [keyRing("Chave da plataforma DeepSeek (platform.deepseek.com/api_keys); gerenciada na lista Chaves de API (várias em uso, uma principal)")],
            },
            permissions,
        ),
        providerDefinition(
            "opencode-go",
            {
                id: "ai_opencode_go",
                name: "OpenCode Go",
                description: "Modelos da assinatura OpenCode Go pela API do gateway, sem sessão do OpenCode no host",
                publicFields: [],
                secretFields: [
                    keyRing(
                        "Chave oc_sk_… da assinatura Go (opencode.ai › Go); gerenciada na lista Chaves de API (várias em uso, uma principal). DeepSeek V4.1 Flash e V4 Pro exigem a região Global em Settings › Privacy",
                        "Chave do OpenCode Go",
                    ),
                ],
            },
            permissions,
        ),
        providerDefinition(
            "command-code",
            {
                id: "ai_command_code",
                name: "Command Code",
                description: "Modelos do Command Code (Claude, GPT, Gemini e abertos) pela Provider API, sem sessão do OpenCode no host",
                publicFields: [],
                secretFields: [
                    keyRing(
                        "Chave do Studio do Command Code (commandcode.ai › Studio › API keys; a mesma da CLI); gerenciada na lista Chaves de API (várias em uso, uma principal). O plano Go não tem acesso à API",
                        "Chave do Command Code",
                    ),
                ],
            },
            permissions,
        ),
        providerDefinition(
            "jev",
            {
                id: "ai_jev",
                name: "JEV",
                description: "Modelo TypeSafe (JEV) de decisão estruturada, não de geração de texto",
                publicFields: [],
                secretFields: [keyRing("Chave da TypeSafe (console.typesafe.ai/keys); gerenciada na lista Chaves de API (várias em uso, uma principal)")],
            },
            permissions,
        ),
        providerDefinition(
            "vercel-gateway",
            {
                id: "ai_vercel_gateway",
                name: "Vercel AI Gateway",
                description: "Modelos de vários provedores (provedor/modelo) pelo Vercel AI Gateway, com o custo informado em cada resposta",
                publicFields: [],
                secretFields: [keyRing("Chave do Vercel AI Gateway (vercel.com › AI Gateway › API Keys); gerenciada na lista Chaves de API (várias em uso, uma principal)", "Chave do AI Gateway")],
            },
            permissions,
        ),
    ]
    return { providersHub, agentsHub, providers }
}

/** Lista na ordem padrão: "Provedores de IA", "Agentes" e os provedores fixos (os filhos não aparecem na lista principal). */
export function aiIntegrationList(options: AiIntegrationsOptions = {}): IntegrationDefinition[] {
    const { providersHub, agentsHub, providers } = aiIntegrations(options)
    return [providersHub, agentsHub, ...providers]
}

export interface AiCostIntegrationsOptions {
    /**
     * As duas fontes viram abas da página "Provedores de IA" ("Cotação do dólar" e "Preços de modelos", OPE-263): saem da
     * lista principal e os caminhos próprios (`fx_ptax`, `models_dev`) redirecionam para
     * `provedores-ia?aba=cotacao-dolar|precos-modelos`. Ids, valores salvos e testers não mudam. Padrão: integrações
     * próprias na lista, como antes.
     */
    inProvidersHub?: boolean
}

/** Fontes públicas do custo de IA (sem credencial): PTAX do Banco Central e preços do models.dev. */
export function aiCostIntegrations(options: AiCostIntegrationsOptions = {}): IntegrationDefinition[] {
    if (!options.inProvidersHub) return [fxPtaxIntegration(), modelsDevIntegration()]
    return [
        fxPtaxIntegration({ parent: AI_PROVIDERS_HUB_ID, hostTab: AI_FX_PTAX_TAB_ID }),
        modelsDevIntegration({ parent: AI_PROVIDERS_HUB_ID, hostTab: AI_MODELS_DEV_TAB_ID }),
    ]
}
