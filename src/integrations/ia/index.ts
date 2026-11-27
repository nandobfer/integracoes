import type { CronJobDeclaration } from "../../core/crons"
import { defineIntegration, extendDefinition, type IntegrationDefinition } from "../../core/definition"
import type { PublicFieldDef, SecretFieldDef } from "../../core/fields"
import { DEEPSEEK_DEFAULT_HOLIDAYS_TEXT } from "./ai/pricing/deepseek"
import { FX_PTAX_DEFAULT_URL, MODELS_DEV_DEFAULT_CATALOG_URL, OPENCODE_DEFAULT_URL } from "./constants"

/**
 * Integração "Inteligência Artificial" (subpath `/ia`) — parte PURA: o hub `ai`, os provedores
 * fixos (filhos do hub, com caminho `ia/<provedor>`), as fontes de custo `fx_ptax` e `models_dev` e as
 * rotinas do custo e das assinaturas. Os provedores customizados entram em tempo de execução
 * (`custom/pure.ts`).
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

export const AI_HUB_ID = "ai"

export const OPENCODE_GO_USAGE_JOB_ID = "opencode-go-usage-refresh"
export const COMMAND_CODE_USAGE_JOB_ID = "command-code-usage-refresh"
export const FX_PTAX_JOB_ID = "fx-ptax-daily"
export const AI_SUBSCRIPTION_DAYS_JOB_ID = "ai-subscription-days"

const keyRing = (description: string, label = "API key"): SecretFieldDef => ({ key: "apiKey", label, description, required: true, keyRing: true })

export interface AiIntegrationsOptions {
    /** Campos e segredos extras do OpenCode de sessão (ex.: SSH e quota no Opex). */
    opencode?: { publicFields?: readonly PublicFieldDef[]; secretFields?: readonly SecretFieldDef[]; sessionsDirectoryPlaceholder?: string }
    /** Descrição do hub na lista de integrações. */
    hubDescription?: string
}

/** Rotinas do custo de IA e da leitura das assinaturas (aparecem em Crons). */
export const AI_CRON_JOBS: readonly CronJobDeclaration[] = [
    { job: { id: OPENCODE_GO_USAGE_JOB_ID, label: "Atualizar o consumo da assinatura OpenCode Go (Console)", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true } },
    { job: { id: COMMAND_CODE_USAGE_JOB_ID, label: "Atualizar o consumo da assinatura Command Code (API da CLI)", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true } },
    { job: { id: FX_PTAX_JOB_ID, label: "Gravar a cotação do dólar (PTAX do Banco Central)", kind: "internal", schedule: { type: "interval", minutes: 180 }, enabled: true } },
    { job: { id: AI_SUBSCRIPTION_DAYS_JOB_ID, label: "Gravar o uso diário das assinaturas de IA (rateio do custo efetivo)", kind: "internal", schedule: { type: "interval", minutes: 30 }, enabled: true } },
]

/** Hub, provedores fixos e fontes de custo, na ordem da lista. */
export function aiIntegrations(options: AiIntegrationsOptions = {}): IntegrationDefinition[] {
    const opencode = defineIntegration({
        id: "ai_opencode",
        name: "OpenCode",
        description: "Servidor OpenCode 2.x: modelos e agentes das suas contas e assinaturas",
        defaultEnvironment: "interno",
        streamsDebugOverPusher: true,
        parent: AI_HUB_ID,
        path: "ia/opencode",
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
    })
    return [
        defineIntegration({
            id: AI_HUB_ID,
            name: "Inteligência Artificial",
            description: options.hubDescription ?? "Provedores de IA (OpenCode, Gemini, Anthropic, OpenAI, DeepSeek, OpenCode Go, JEV) e as features do app que os usam",
            defaultEnvironment: "externo",
            path: "ia",
            streamsDebugOverPusher: true,
            publicFields: [],
            secretFields: [],
            cronJobs: AI_CRON_JOBS,
        }),
        options.opencode
            ? extendDefinition(opencode, {
                  publicFields: [...opencode.publicFields, ...(options.opencode.publicFields ?? [])],
                  secretFields: [...opencode.secretFields, ...(options.opencode.secretFields ?? [])],
              })
            : opencode,
        defineIntegration({
            id: "ai_gemini",
            name: "Gemini",
            description: "Modelos Google Gemini pela API do Google AI Studio",
            defaultEnvironment: "externo",
            streamsDebugOverPusher: true,
            parent: AI_HUB_ID,
            path: "ia/gemini",
            publicFields: [],
            secretFields: [keyRing("Chave do Google AI Studio (aistudio.google.com/apikey); gerenciada na lista Chaves de API (várias em uso, uma principal)")],
        }),
        defineIntegration({
            id: "ai_anthropic",
            name: "Anthropic",
            description: "Modelos Claude pela API da Anthropic",
            defaultEnvironment: "externo",
            streamsDebugOverPusher: true,
            parent: AI_HUB_ID,
            path: "ia/anthropic",
            publicFields: [],
            secretFields: [keyRing("Chave do Claude Console (platform.claude.com/settings/keys); gerenciada na lista Chaves de API (várias em uso, uma principal)")],
        }),
        defineIntegration({
            id: "ai_openai",
            name: "OpenAI",
            description: "Modelos GPT e da série o pela API da OpenAI",
            defaultEnvironment: "externo",
            streamsDebugOverPusher: true,
            parent: AI_HUB_ID,
            path: "ia/openai",
            publicFields: [],
            secretFields: [keyRing("Chave da plataforma OpenAI (platform.openai.com/api-keys); gerenciada na lista Chaves de API (várias em uso, uma principal)")],
        }),
        defineIntegration({
            id: "ai_deepseek",
            name: "DeepSeek",
            description: "Modelos DeepSeek pela API da DeepSeek",
            defaultEnvironment: "externo",
            streamsDebugOverPusher: true,
            parent: AI_HUB_ID,
            path: "ia/deepseek",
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
        }),
        defineIntegration({
            id: "ai_opencode_go",
            name: "OpenCode Go",
            description: "Modelos da assinatura OpenCode Go pela API do gateway, sem sessão do OpenCode no host",
            defaultEnvironment: "externo",
            streamsDebugOverPusher: true,
            parent: AI_HUB_ID,
            path: "ia/opencode-go",
            publicFields: [],
            secretFields: [
                keyRing(
                    "Chave oc_sk_… da assinatura Go (opencode.ai › Go); gerenciada na lista Chaves de API (várias em uso, uma principal). DeepSeek V4.1 Flash e V4 Pro exigem a região Global em Settings › Privacy",
                    "Chave do OpenCode Go",
                ),
            ],
        }),
        defineIntegration({
            id: "ai_command_code",
            name: "Command Code",
            description: "Modelos do Command Code (Claude, GPT, Gemini e abertos) pela Provider API, sem sessão do OpenCode no host",
            defaultEnvironment: "externo",
            streamsDebugOverPusher: true,
            parent: AI_HUB_ID,
            path: "ia/command-code",
            publicFields: [],
            secretFields: [
                keyRing(
                    "Chave do Studio do Command Code (commandcode.ai › Studio › API keys; a mesma da CLI); gerenciada na lista Chaves de API (várias em uso, uma principal). O plano Go não tem acesso à API",
                    "Chave do Command Code",
                ),
            ],
        }),
        defineIntegration({
            id: "ai_jev",
            name: "JEV",
            description: "Modelo TypeSafe (JEV) de decisão estruturada, não de geração de texto",
            defaultEnvironment: "externo",
            streamsDebugOverPusher: true,
            parent: AI_HUB_ID,
            path: "ia/jev",
            publicFields: [],
            secretFields: [keyRing("Chave da TypeSafe (console.typesafe.ai/keys); gerenciada na lista Chaves de API (várias em uso, uma principal)")],
        }),
    ]
}

/** Fontes públicas do custo de IA (sem credencial): PTAX do Banco Central e preços do models.dev. */
export function aiCostIntegrations(): IntegrationDefinition[] {
    return [
        defineIntegration({
            id: "fx_ptax",
            name: "Cotação do dólar (PTAX)",
            description: "PTAX de venda do Banco Central, gravada por dia, para os custos de IA em R$",
            defaultEnvironment: "externo",
            streamsDebugOverPusher: true,
            publicFields: [{ key: "baseUrl", label: "URL do serviço PTAX", description: "Serviço OData do Banco Central (Olinda)", kind: "url", defaultValue: FX_PTAX_DEFAULT_URL, placeholder: FX_PTAX_DEFAULT_URL, required: true }],
            secretFields: [],
        }),
        defineIntegration({
            id: "models_dev",
            name: "Preços de modelos (models.dev)",
            description: "Catálogo público de preços por modelo (Anthropic, OpenAI, Gemini) para o custo de tabela",
            defaultEnvironment: "externo",
            streamsDebugOverPusher: true,
            publicFields: [{ key: "apiUrl", label: "URL do catálogo", description: "JSON com os modelos e os preços por 1M de tokens", kind: "url", defaultValue: MODELS_DEV_DEFAULT_CATALOG_URL, placeholder: MODELS_DEV_DEFAULT_CATALOG_URL, required: true }],
            secretFields: [],
        }),
    ]
}
