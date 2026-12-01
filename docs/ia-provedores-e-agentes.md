# IA: Provedores de IA e Agentes

Desde a 0.8.0 (OPE-230 do Opex), a IA tem duas integrações-mãe:

| Integração | Id | Página | O que é |
|---|---|---|---|
| **Provedores de IA** | `ai_providers` | `/integracoes/provedores-ia` | Os provedores (filhos), as chaves, os modelos, o consumo, os testes e as rotinas de custo. Vem pronta da biblioteca. |
| **Agentes** | `ai` | `/integracoes/ia` | Os agentes/features do app que usam IA: uma aba por agente, com provedor, modelo e reservas. As abas vêm do app. |

O app implementa **só os próprios agentes** (nome, papel, prompt, ferramentas e a aba de configuração). Provedores,
chaveiro, fallback, consumo e geração são da biblioteca. A biblioteca não conhece os agentes de nenhum app.

## Provedores

| Provedor | Integração | Página |
|---|---|---|
| OpenCode (sessão) | `ai_opencode` | `provedores-ia/opencode` |
| Gemini, Anthropic, OpenAI, DeepSeek | `ai_gemini`, `ai_anthropic`, `ai_openai`, `ai_deepseek` | `provedores-ia/<provedor>` |
| OpenCode Go, Command Code | `ai_opencode_go`, `ai_command_code` | `provedores-ia/opencode-go`, `provedores-ia/command-code` |
| JEV (decisão estruturada) | `ai_jev` | `provedores-ia/jev` |
| Vercel AI Gateway | `ai_vercel_gateway` | `provedores-ia/vercel-gateway` |
| Customizados (OpenAI compatible) | `ai_custom_<slug>` | `provedores-ia/custom-<slug>` |

- Os ids e os documentos (`integration_configs`, chaveiro, `ai_consumption_logs`, `ai_usage_logs`) são os mesmos de
  antes: mudar de mãe não exige recadastro. Os caminhos antigos `ia/<provedor>` e `ia/custom-<slug>` redirecionam.
- **Vercel AI Gateway** (formato do Zaturno CRM, sem `env`): chaves no chaveiro, catálogo público `GET /v1/models` (só
  modelos de linguagem, agrupados pelo dono), chave conferida por `GET /v1/credits` (sem gastar), geração pelo
  `@ai-sdk/gateway` (peer opcional; use a mesma versão que o `ai` instalado depende) e custo cobrado lido de
  `providerMetadata.gateway.cost` em cada passo (também é o custo de tabela). A aba Consumo mostra o custo e o saldo
  somado das chaves (`GET /api/ai/providers/vercel-gateway/credits`).
- **Permissões** (opcional): `aiIntegrations({ providersPermissions, agentsHub: { permissions } })`. São chaves opacas do
  app (ex.: Perfix no Zaturno); as dos provedores e as dos agentes são independentes. Sem elas, vale o `authorize` do app.

## Declarar os agentes do app

```ts
// definições (puro)
import { aiIntegrationList, configureIa } from "@nandobfer/integracoes/ia"
import { createAiAgentRegistry, defineAiAgent } from "@nandobfer/integracoes/ia/agents"

configureIa({ appName: "MeuApp", originLabels: { "resumo": "Resumos" } })

export const AGENTS = createAiAgentRegistry([
    defineAiAgent({ id: "resumidor", label: "Resumidor", role: "Resume pedidos em uma linha", settingsKeys: ["resumo"] }),
    defineAiAgent({ id: "entrevistador", label: "Entrevistador", role: "Conduz a entrevista do negócio", settingsKeys: ["entrevista"], requirements: { needsTools: true } }),
])

export const registry = createIntegrationRegistry({ integrations: [...aiIntegrationList(), ...aiCostIntegrations()] })
```

```ts
// servidor
import { aiServerAdapters } from "@nandobfer/integracoes/ia/server"
import { agentAvailability, aiAgentsTester, assertAgentCatalog, loadAgentSettings, normalizeProviderFields, persistAgentSettings } from "@nandobfer/integracoes/ia/agents/server"

const adapters = aiServerAdapters({
    // Teste do hub "Agentes": disponibilidade de cada agente ligado.
    agentsTester: aiAgentsTester(async () => {
        const { settings } = await loadAgentSettings("resumo", resumoSchema, RESUMO_PADRAO)
        return [{ label: "Resumidor", enabled: settings.enabled, availability: await agentAvailability(settings, '"Resumidor"') }]
    }),
})

export async function salvarResumo(input: ResumoSettings, actorId: string) {
    const next = normalizeProviderFields(input)
    await assertAgentCatalog(next) // modelo, variante e agente existem no provedor
    const before = await loadAgentSettings("resumo", resumoSchema, RESUMO_PADRAO)
    await persistAgentSettings("resumo", next, actorId, before) // auditoria FeatureIA + evento ai-feature-updated
}
```

```tsx
// cliente
import { aiClientAdapters } from "@nandobfer/integracoes/ia/react"

const clients = [...aiClientAdapters({ tabs: [{ id: "resumidor", label: "Resumidor", icon: FileText, component: ResumidorTab }] })]
```

### Agente de texto padrão (0.23.0)

Para um agente que responde em JSON (como os da landing e o Redator de termos), o core oferece as peças prontas:

- `aiAgentSettingsSchema`, `AI_AGENT_SETTINGS_DEFAULTS` e `AiAgentSettingsDto` (`/ia/agents`): ligado, provedor e modelo com
  reservas, temperatura, máximo de tokens e instruções extras.
- `runAgentText({ agentKey, settings, instructions, prompt, signal, subject, title })` e `parseJsonAnswer(texto)`
  (`ia/agents/generate`, só servidor): a corrente de modelos pelo `streamAi`, com o consumo na origem `agentKey`.
- `agentCheck(settings, label)` (`ia/agents/check`): a disponibilidade para o teste do hub "Agentes".
- `AiAgentSettingsTab` (`ia/features/ai/components/AiAgentSettingsTab`): a aba da configuração, por `GET`/`PUT` numa
  rota do app. É a aba dos agentes da landing e do Redator de termos (`termosAiAgentTabs()`, ver `termos-ia.md`).

## Gerar e usar as reservas

- **Uma chamada**: `streamAi({ provider, model, variant, instructions, prompt, consumption: { origin, subject } })` gera
  em streaming, nunca lança e grava o consumo (`ai_consumption_logs`) atribuído à chave que respondeu.
- **Loop de ferramentas**: `prepareModel(...)` devolve o modelo da AI SDK, as opções do provedor, `apiKeyId` e
  `takeStepCost(providerMetadata)` para o custo de cada passo.
- **Reservas** (`/ia/agents`): `runModelChain(modelChainOf(principal, reservas), tentativa, { shouldFallback, reason,
  onSwitch, signal, attachOnly })` tenta o principal e só troca de modelo quando a falha é do modelo/provedor;
  cancelamento para na hora. O app decide o que é "falha do modelo" e o texto da retomada.
- **Chaveiro**: várias chaves por provedor, várias em uso (rodízio por geração) e uma principal; troca de chave em
  401/402/403/429. Tudo dentro de `prepareModel`/`streamAi`: o app não lida com chave.

## Provedor customizado em uso

`configureIaServer({ customProviderUsages: async (providerId) => [{ label, href }] })` informa onde o app usa um
provedor customizado (features, agentes, reservas). A confirmação da exclusão lista esses usos e permite excluir; as
configurações guardam o valor e os seletores mostram **"Provedor removido"** até o usuário trocar.

## Adoção nos outros apps (não executada na 0.8.0)

- **Opex**: aplicação de referência (já na 0.8.0).
- **Zaturno CRM** (v0.7.4, camada de IA local em `src/lib/ai`): trocar `providers`, `provider-clients`, `generate`,
  `fallback`, `api-keys`, `key-rotation`, `catalog`, `usage`, `vercel-gateway*` e as telas de provedor pelo `/ia`;
  registrar `aiIntegrationList({ providersPermissions: { view: "integrations.ai.view", edit: "integrations.ai.edit" } })`;
  migrar `AI_FEATURE_IDS`/`ai_feature_settings` para `loadAgentSettings`/`persistAgentSettings` e o
  `runWithAiFallback` para `runModelChain`; o `env` legado das chaves deixa de existir (as chaves vão para o chaveiro).
- **dndicas e ciliar** (sem a biblioteca): adotar antes a central (`docs/adocao-dndicas.md`); depois trocar `src/lib/ai`
  pelo `/ia`, injetar o ator do JEV e o User-Agent por `configureIa` e declarar os agentes (Opex, Maddox, Entender com
  IA, Importador, Gerador de imagens; Entrevistador, Resumo e Título de pedido) com `defineAiAgent`. A geração de
  imagens do dndicas continua no app.
