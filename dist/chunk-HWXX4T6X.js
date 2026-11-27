import { OPENCODE_DEFAULT_URL, DEEPSEEK_DEFAULT_HOLIDAYS_TEXT, FX_PTAX_DEFAULT_URL, MODELS_DEV_DEFAULT_CATALOG_URL } from './chunk-QZD57BDF.js';
import { AI_PROVIDER_IDS, isCustomAiProviderId, AI_TEXT_PROVIDER_IDS } from './chunk-L4LATXDH.js';
import { defineIntegration, extendDefinition } from './chunk-572SWGSS.js';
import { z } from 'zod';

var aiProviderIdSchema = z.custom((value) => typeof value === "string" && (AI_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value)), { message: "Provedor de IA inv\xE1lido" });
var aiTextProviderIdSchema = z.custom((value) => typeof value === "string" && (AI_TEXT_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value)), { message: "Provedor de IA inv\xE1lido" });
function aiProviderIdIn(allowed) {
  return z.custom((value) => typeof value === "string" && (allowed.includes(value) || isCustomAiProviderId(value)), { message: "Provedor de IA inv\xE1lido" });
}

// src/integrations/ia/ai/consumption-events.ts
var AI_CONSUMPTION_UPDATED_EVENT = "ai-consumption-updated";

// src/integrations/ia/index.ts
var AI_HUB_ID = "ai";
var OPENCODE_GO_USAGE_JOB_ID = "opencode-go-usage-refresh";
var COMMAND_CODE_USAGE_JOB_ID = "command-code-usage-refresh";
var FX_PTAX_JOB_ID = "fx-ptax-daily";
var AI_SUBSCRIPTION_DAYS_JOB_ID = "ai-subscription-days";
var keyRing = (description, label = "API key") => ({ key: "apiKey", label, description, required: true, keyRing: true });
var AI_CRON_JOBS = [
  { job: { id: OPENCODE_GO_USAGE_JOB_ID, label: "Atualizar o consumo da assinatura OpenCode Go (Console)", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true } },
  { job: { id: COMMAND_CODE_USAGE_JOB_ID, label: "Atualizar o consumo da assinatura Command Code (API da CLI)", kind: "internal", schedule: { type: "interval", minutes: 5 }, enabled: true } },
  { job: { id: FX_PTAX_JOB_ID, label: "Gravar a cota\xE7\xE3o do d\xF3lar (PTAX do Banco Central)", kind: "internal", schedule: { type: "interval", minutes: 180 }, enabled: true } },
  { job: { id: AI_SUBSCRIPTION_DAYS_JOB_ID, label: "Gravar o uso di\xE1rio das assinaturas de IA (rateio do custo efetivo)", kind: "internal", schedule: { type: "interval", minutes: 30 }, enabled: true } }
];
function aiIntegrations(options = {}) {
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
        description: "Endere\xE7o do opencode serve (2.x) que o servidor do app alcan\xE7a. Em Docker, use o IP do host, n\xE3o 127.0.0.1",
        kind: "url",
        placeholder: OPENCODE_DEFAULT_URL,
        required: true,
        urlOriginOnly: true
      },
      {
        key: "directory",
        label: "Diret\xF3rio das sess\xF5es",
        description: "Pasta (na m\xE1quina do OpenCode, precisa existir) em que as sess\xF5es do app s\xE3o criadas; vazio usa a do servidor",
        kind: "text",
        placeholder: options.opencode?.sessionsDirectoryPlaceholder ?? "/home/usuario/app-ia"
      }
    ],
    secretFields: [{ key: "password", label: "Senha do servidor", description: "OPENCODE_PASSWORD do opencode serve (usu\xE1rio opencode, autentica\xE7\xE3o Basic)", required: true }]
  });
  return [
    defineIntegration({
      id: AI_HUB_ID,
      name: "Intelig\xEAncia Artificial",
      description: options.hubDescription ?? "Provedores de IA (OpenCode, Gemini, Anthropic, OpenAI, DeepSeek, OpenCode Go, JEV) e as features do app que os usam",
      defaultEnvironment: "externo",
      path: "ia",
      streamsDebugOverPusher: true,
      publicFields: [],
      secretFields: [],
      cronJobs: AI_CRON_JOBS
    }),
    options.opencode ? extendDefinition(opencode, {
      publicFields: [...opencode.publicFields, ...options.opencode.publicFields ?? []],
      secretFields: [...opencode.secretFields, ...options.opencode.secretFields ?? []]
    }) : opencode,
    defineIntegration({
      id: "ai_gemini",
      name: "Gemini",
      description: "Modelos Google Gemini pela API do Google AI Studio",
      defaultEnvironment: "externo",
      streamsDebugOverPusher: true,
      parent: AI_HUB_ID,
      path: "ia/gemini",
      publicFields: [],
      secretFields: [keyRing("Chave do Google AI Studio (aistudio.google.com/apikey); gerenciada na lista Chaves de API (v\xE1rias em uso, uma principal)")]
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
      secretFields: [keyRing("Chave do Claude Console (platform.claude.com/settings/keys); gerenciada na lista Chaves de API (v\xE1rias em uso, uma principal)")]
    }),
    defineIntegration({
      id: "ai_openai",
      name: "OpenAI",
      description: "Modelos GPT e da s\xE9rie o pela API da OpenAI",
      defaultEnvironment: "externo",
      streamsDebugOverPusher: true,
      parent: AI_HUB_ID,
      path: "ia/openai",
      publicFields: [],
      secretFields: [keyRing("Chave da plataforma OpenAI (platform.openai.com/api-keys); gerenciada na lista Chaves de API (v\xE1rias em uso, uma principal)")]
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
          description: "Feriados chineses em que o dia inteiro usa a tarifa fora de pico no custo de tabela: uma data AAAA-MM-DD por linha (calend\xE1rio de Pequim). J\xE1 vem com os feriados oficiais de 2026 e 2027; acrescente os anos seguintes quando o Conselho de Estado publicar",
          kind: "textarea",
          defaultValue: DEEPSEEK_DEFAULT_HOLIDAYS_TEXT,
          placeholder: "2027-01-01\n2027-02-05"
        }
      ],
      secretFields: [keyRing("Chave da plataforma DeepSeek (platform.deepseek.com/api_keys); gerenciada na lista Chaves de API (v\xE1rias em uso, uma principal)")]
    }),
    defineIntegration({
      id: "ai_opencode_go",
      name: "OpenCode Go",
      description: "Modelos da assinatura OpenCode Go pela API do gateway, sem sess\xE3o do OpenCode no host",
      defaultEnvironment: "externo",
      streamsDebugOverPusher: true,
      parent: AI_HUB_ID,
      path: "ia/opencode-go",
      publicFields: [],
      secretFields: [
        keyRing(
          "Chave oc_sk_\u2026 da assinatura Go (opencode.ai \u203A Go); gerenciada na lista Chaves de API (v\xE1rias em uso, uma principal). DeepSeek V4.1 Flash e V4 Pro exigem a regi\xE3o Global em Settings \u203A Privacy",
          "Chave do OpenCode Go"
        )
      ]
    }),
    defineIntegration({
      id: "ai_command_code",
      name: "Command Code",
      description: "Modelos do Command Code (Claude, GPT, Gemini e abertos) pela Provider API, sem sess\xE3o do OpenCode no host",
      defaultEnvironment: "externo",
      streamsDebugOverPusher: true,
      parent: AI_HUB_ID,
      path: "ia/command-code",
      publicFields: [],
      secretFields: [
        keyRing(
          "Chave do Studio do Command Code (commandcode.ai \u203A Studio \u203A API keys; a mesma da CLI); gerenciada na lista Chaves de API (v\xE1rias em uso, uma principal). O plano Go n\xE3o tem acesso \xE0 API",
          "Chave do Command Code"
        )
      ]
    }),
    defineIntegration({
      id: "ai_jev",
      name: "JEV",
      description: "Modelo TypeSafe (JEV) de decis\xE3o estruturada, n\xE3o de gera\xE7\xE3o de texto",
      defaultEnvironment: "externo",
      streamsDebugOverPusher: true,
      parent: AI_HUB_ID,
      path: "ia/jev",
      publicFields: [],
      secretFields: [keyRing("Chave da TypeSafe (console.typesafe.ai/keys); gerenciada na lista Chaves de API (v\xE1rias em uso, uma principal)")]
    })
  ];
}
function aiCostIntegrations() {
  return [
    defineIntegration({
      id: "fx_ptax",
      name: "Cota\xE7\xE3o do d\xF3lar (PTAX)",
      description: "PTAX de venda do Banco Central, gravada por dia, para os custos de IA em R$",
      defaultEnvironment: "externo",
      streamsDebugOverPusher: true,
      publicFields: [{ key: "baseUrl", label: "URL do servi\xE7o PTAX", description: "Servi\xE7o OData do Banco Central (Olinda)", kind: "url", defaultValue: FX_PTAX_DEFAULT_URL, placeholder: FX_PTAX_DEFAULT_URL, required: true }],
      secretFields: []
    }),
    defineIntegration({
      id: "models_dev",
      name: "Pre\xE7os de modelos (models.dev)",
      description: "Cat\xE1logo p\xFAblico de pre\xE7os por modelo (Anthropic, OpenAI, Gemini) para o custo de tabela",
      defaultEnvironment: "externo",
      streamsDebugOverPusher: true,
      publicFields: [{ key: "apiUrl", label: "URL do cat\xE1logo", description: "JSON com os modelos e os pre\xE7os por 1M de tokens", kind: "url", defaultValue: MODELS_DEV_DEFAULT_CATALOG_URL, placeholder: MODELS_DEV_DEFAULT_CATALOG_URL, required: true }],
      secretFields: []
    })
  ];
}

export { AI_CONSUMPTION_UPDATED_EVENT, AI_CRON_JOBS, AI_HUB_ID, AI_SUBSCRIPTION_DAYS_JOB_ID, COMMAND_CODE_USAGE_JOB_ID, FX_PTAX_JOB_ID, OPENCODE_GO_USAGE_JOB_ID, aiCostIntegrations, aiIntegrations, aiProviderIdIn, aiProviderIdSchema, aiTextProviderIdSchema };
