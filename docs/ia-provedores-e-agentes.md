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
- **Fontes de custo como abas** (opcional, 0.27.0): `aiCostIntegrations({ inProvidersHub: true })` hospeda "Cotação do
  dólar (PTAX)" (`fx_ptax`) e "Preços de modelos (models.dev)" (`models_dev`) como as abas "Cotação do dólar"
  (`?aba=cotacao-dolar`) e "Preços de modelos" (`?aba=precos-modelos`) de "Provedores de IA", ao lado de "Provedores"
  (padrão). Elas saem da lista principal, `/integracoes/fx_ptax` e `/integracoes/models_dev` redirecionam para a aba, e
  cada aba (`HostedIntegrationPanel`) tem os campos, a Documentação da API com o explorador, o "Testar conexão" e os
  logs pelo botão do título; com uma gravação em andamento, a troca de aba espera ela terminar. Ids, valores
  salvos, testers e a rotina `fx-ptax-daily` não mudam. Sem a opção, continuam integrações próprias (e os subpaths
  `/fx-ptax` e `/models-dev` seguem exportados como antes).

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

## Usuário final e parâmetros extras do provedor customizado (0.25.0)

Alguns servidores OpenAI compatible exigem campos fora do padrão do Chat Completions. O Kado, por exemplo, recusa a
chamada sem um `safety_identifier` estável e opaco por usuário final. O diálogo do provedor customizado tem a seção
**"Corpo da requisição"**, gravada no cadastro (`ai_custom_providers`):

- **Parâmetros extras** (`extraBody`, gravado como texto JSON em `extraBodyJson`): um objeto JSON de até 8 KB mesclado no
  corpo de **toda geração** daquele provedor (ex.: `{ "metadata": { "region": "BR" } }`). As chaves `model`, `messages`,
  `stream`, `stream_options`, `tools` e `tool_choice` são recusadas, assim como o campo do identificador quando ele está
  ligado. Os campos que o SDK monta com valor (ex.: `temperature` da chamada) vêm por cima; um extra só vale onde o SDK
  não pôs valor. Não é lugar de segredo: o JSON aparece no diálogo.
- **Identificador do usuário final** (`endUserId: { enabled, field }`, campo padrão `safety_identifier`): ligado, toda
  geração leva `[field]: sha256(id)` em hex (64 caracteres). O valor é sempre o hash, nunca o id cru.

Quem é o usuário final quem decide é o **app**, nesta ordem:

1. `endUser` da chamada (`streamAi({ ..., endUser })` ou `prepareModel({ ..., endUser })`): o id cru do usuário final
   daquela geração;
2. o gancho `configureIaServer({ endUserId: ({ providerId, origin }) => id | null })`, para um critério único do app
   (`origin` é a origem do consumo, quando a chamada informa);
3. sem os dois (ou com `null`), o **id de reserva do provedor**: um UUID aleatório gravado no cadastro na primeira
   geração que precisa dele (`fallbackEndUserId`). É estável entre sessões, reinícios e trocas de chave e diferente
   entre bancos; só muda se o provedor for excluído e criado de novo.

O id cru precisa ser estável e não deve trocar por sessão. Exemplos: o Opex usa o id da instância (um UUID gravado no
banco dele), o mesmo para qualquer agente ou feature. O Zaturno pode escolher depois empresa, cliente ou usuário, pelo
gancho ou pelo `endUser` de cada chamada. Se o gancho lançar erro, a geração falha com "Não foi possível obter o
identificador do usuário final de <provedor>.".

Os extras e o identificador não vão para log, auditoria (que registra só `parametrosExtras: boolean` e o nome do campo),
evento de tempo real nem mensagem de erro. Com o corpo customizado ligado, os erros do modelo são reconstruídos na
fronteira (0.25.3), porque o texto livre, a resposta e qualquer cabeçalho do provedor (inclusive `Retry-After`) podem ecoar
o identificador ou um extra (até numérico): o `APICallError` vira um novo só com o status e o `isRetryable`, com a
mensagem local "<provedor> recusou a geração (HTTP <status>).", sem `requestBodyValues`, resposta, cabeçalhos, `data` nem
causa (as novas tentativas da AI SDK usam o recuo padrão, sem o `Retry-After`). Outros erros ficam com o nome e uma mensagem local
(cancelamento e prazo mantêm a deles), e o `request.body` do resultado não segue adiante. Assim o `console.error` do
`streamText` sem `onError` e o erro entregue ao usuário não carregam esses valores; o diagnóstico do provedor fica de fora
(desligue a opção para ver a mensagem original). O "Testar conexão" continua só com `GET /models`. Desligado e sem extras, o
cliente da AI SDK é criado como antes (sem `transformRequestBody`). Limitação: num 429 o rodízio troca de chave e não
espera o `Retry-After`.

## Ferramentas sob demanda e cache de prompt (0.28.0)

Núcleo genérico do padrão "lista fixa com ferramenta-proxy" (origem: Zaturno ZC-88/ZC-91; trazido para a lib na OPE-267).
Puro: só `fuse.js` (peer opcional), sem zod, Mongoose nem código do app. Quem adota continua dono da política (quem pode
usar o quê), da execução pela proxy e da persistência.

- `@nandobfer/integracoes/modules/integrations/ia/ai/dynamic-tools/index`:
  - `searchTools(entries, { consulta, dominio?, preferirDominio?, limite })`: busca tolerante (fuse.js) no título,
    resumo, nome, descrição e rótulo do domínio. Recebe **só** as entradas permitidas no turno; devolve nome, título,
    resumo e risco (nunca o esquema). `oneLineSummary(descrição)` gera o resumo de uma linha.
  - `dynamicToolsPromptBlock({ domains, coreDescription, searchTool, executeTool })`: bloco das instruções com os
    domínios (id, rótulo, uma linha, quantidade), na ordem recebida — que precisa ser fixa.
  - `budgetedSearchResult`, `schemaParts`, `schemaByNameResult` e `withReadableParts`: a resposta da busca montada
    dentro do orçamento (`SEARCH_OUTPUT_BUDGET`, teto `SEARCH_OUTPUT_HARD_LIMIT`) sem cortar um esquema no meio;
    esquema grande é lido pelo nome em partes válidas (até `SCHEMA_MAX_PARTS`).
  - `cachedSchema(chave, converter)`: conversão de esquema por processo (falha não é guardada).
- `@nandobfer/integracoes/modules/integrations/ia/ai/prompt-cache`: `cachedInstructions(provider, texto)` devolve, na
  Anthropic, a mensagem de sistema com `providerOptions.anthropic.cacheControl: { type: "ephemeral" }` (para passar em
  `instructions` do `streamAi`) e o texto puro nos outros provedores; `markLastMessageForCache(provider, mensagens)`
  marca só a última mensagem (use no `prepareStep`, devolvendo `{ messages }`). Cópias: a entrada nunca é alterada e as
  marcações não vão para o histórico gravado. Os demais provedores fazem cache automático; o consumo lido do cache já
  sai em `tokensFromUsage` (`cacheRead`/`cacheWrite`).

## Modelos de decisão (0.29.0)

Modelos que respondem perguntas tipadas (sim/não, nota, escolha) com probabilidade, sem gerar texto (OPE-268). Não
listamos como decisão quem só tem o adaptador por saída estruturada (a probabilidade sai "chutada" num JSON): por isso
a Anthropic fica de fora.

| Provedor | Modelos | Origem da lista |
|---|---|---|
| Gemini | `gemini-decision-2`, `gemini-decision-1` | Tabela `ai/decision-models` (interseção com a lista do Google quando ela os traz) |
| OpenAI | `gpt-6-luna` (o mesmo id também é texto) | Tabela `ai/decision-models` |
| Vercel AI Gateway | `type: "evaluation"` do `GET /v1/models` | Ao vivo (limite = `context_window`, preço `pricing.input`/`pricing.request`) |
| JEV | `listJevModels` | API do JEV (todos são decisão) |

- **Catálogo:** `listAiModels(provider, { kind: "decision" })` e `GET /api/ai/providers/:provider/models?kind=decision`;
  `supportsDecisionModels(provider)`. Cada `AiModelDto` de decisão traz `modality: "decision"` e `decision`
  (`maxInputTokens`, `maxQuestions`, `questionTypes`, `confidence`, `inputPricePerMillionUsd`, `requestPriceUsd`;
  desconhecido = `null`, nunca inventado). A página do provedor junta texto e decisão, com o selo **"Decisão"** e os
  limites.
- **Chamada única** (só servidor): `decide({ provider, model, tracking: { feature, subject }, state, questions, signal })`
  de `@nandobfer/integracoes/modules/integrations/ia/ai/decide`. Perguntas no formato do JEV (`noul` vira `boolean`;
  `score` e `choice` mantêm os critérios); devolve `{ model, answers, refused, usage, costUsd, apiKeyId }` com as
  respostas no formato do JEV (`confidence` lida de `providerMetadata.<provedor>.confidence`, `null` sem ela). Pergunta
  recusada fica de fora de `answers` (em `refused`). O JEV continua pelo `askJevSystemOne`; os demais, pela
  `experimental_decide` da AI SDK com o rodízio das chaves em uso.
- **Limites:** antes de chamar, perguntas acima de `maxQuestions` ou estado acima de `maxInputTokens` (estimativa de
  4 caracteres por token) lançam `AiProviderError` em pt-BR. No Gateway, a leitura dos limites no catálogo respeita o
  `signal` (0.29.1): prazo ou cancelamento interrompe a espera e lança, sem chamar o modelo. Cancelado durante o
  carregamento do catálogo, a consulta nem começa, e a rejeição de uma consulta abandonada é sempre consumida (0.29.2).
  O JEV tem dois limites, 64 mil tokens por requisição (`maxInputTokens`) e 32 mil para o estado com uma pergunta
  (`maxQuestionTokens`), e quem os confere é o provedor: a estimativa não barra a chamada, e a recusa por tamanho
  (`max_tokens_exceeded`) vira uma mensagem com os dois limites (0.29.3).
- **Erros:** a mensagem é montada só com a classe do erro e o status HTTP (ex.: "O Gemini recusou a decisão (HTTP
  400)"); o texto do provedor nunca é copiado, porque pode trazer trechos do estado enviado (0.29.1).
- **Recusa:** a AI SDK lança a recusa antes de devolver o resultado; o `decide()` lê o uso direto da resposta do
  provedor e grava a chamada com ele (ou com uso e custo `null`, quando o provedor não informa) (0.29.1).
- **Consumo e custo:** o JEV continua em `ai_usage_logs` (`jev-usage-updated`); Gemini, OpenAI e Gateway gravam no
  consumo do provedor (`ai_consumption_logs`, `origin` = `tracking.feature`, `dedupKey: decision:<uuid>`). Custo =
  tokens de entrada × preço por milhão + preço por requisição (a saída não é cobrada); com faixas de entrada
  (`decision.inputPriceTiers`, ex.: `gpt-6-luna` a US$ 0,10/M até 272.000 tokens e US$ 0,20/M acima, até 1.050.000), a
  entrada inteira usa o preço da faixa alcançada (0.29.1); no Gateway, o custo cobrado de `providerMetadata.gateway.cost`
  e as faixas de `pricing.input_tiers`. O `costUsd` volta para o consumidor somar no custo da execução.
- **Escolha com modalidade:** `ModelChoice.modality?: "decision"` (`features/ai/model-fallbacks`); `sameModelChoice`
  diferencia texto e decisão do mesmo id. Na interface, `ProviderModelCard`/`ModelPickerField` aceitam
  `modalities={["text", "decision"]}` e `names.modality`; `useAiModelsByModality(provider, modalities)` junta as duas
  listas. Se uma modalidade falha e a outra responde, a lista mostra a que respondeu, `partialError` aponta a que falhou
  e `retryFailed()` tenta só ela; a página do provedor e o seletor mostram o aviso com "Tentar de novo" (0.29.1).
  `isError` só quando todas falham. Com a modalidade salva conhecida, o campo e a variante usam só a entrada da mesma
  modalidade: se o catálogo dela falhou, o campo mostra o id salvo sem variante, sem emprestar as variantes do mesmo id
  na outra modalidade (0.29.2). Sem a prop, nada muda.
- **SDK:** exige a família AI SDK sobre `@ai-sdk/provider` 4.0.40 (`ai` 7.0.189, `@ai-sdk/google` 4.0.133,
  `@ai-sdk/openai` 4.0.130, `@ai-sdk/gateway` 4.0.162; ver o CHANGELOG).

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
