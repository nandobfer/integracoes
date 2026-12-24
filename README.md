# @nandobfer/integracoes

Central de **Integrações** reutilizável para apps Next.js (App Router), extraída do Opex. Ela configura
serviços externos pela tela, guarda credenciais cifradas no banco, testa conexões, mostra o debug ao
vivo, explora a documentação OpenAPI e roda rotinas periódicas. Usada no Opex, no Zaturno CRM, no
dndicas e em qualquer outro projeto.

- **Um contrato de adaptador** para toda integração, da biblioteca ou do app: definição pura,
  parte de servidor e parte de cliente (`docs/criar-adaptador.md`).
- **Integrações comuns prontas**: Pusher/Soketi, SMTP, Storage S3, Gotenberg (HTML → PDF/PNG),
  GitHub, Crons, API interna e IA: **Provedores de IA** (9 provedores com Vercel AI Gateway, provedores customizados
  OpenAI compatible, chaveiro com rodízio, consumo, custos com PTAX e models.dev) e **Agentes** (core para o app declarar
  os próprios agentes: configuração salva, disponibilidade, corrente de reservas e geração).
- **Dados compatíveis** com o núcleo que os três apps já usam: coleções `integration_configs`,
  `integration_statuses`, `integration_logs` (TTL 48 h), `integration_cron_jobs`, `api_tokens`, cifra
  AES-256-GCM `{ v, iv, tag, ct }` com `INTEGRATIONS_ENCRYPTION_KEY` e precedência banco → ambiente → padrão.

## Instalação

O pacote é instalado direto do GitHub, sem token nem registry. O `dist/` é versionado e cada versão é uma
**tag imutável** `vX.Y.Z`:

```bash
pnpm add github:nandobfer/integracoes#v0.29.4
```

```json
{ "dependencies": { "@nandobfer/integracoes": "github:nandobfer/integracoes#v0.29.4" } }
```

A versão estável atual é a última entrada do `CHANGELOG.md` (e a tag mais recente do repositório); a cada release, os
exemplos acima passam a apontar para ela.

Com lockfile, o pnpm baixa o tarball do codeload do GitHub: a imagem Docker não precisa de `git`.

As bibliotecas pesadas são **dependências de par** (opcionais conforme o subpath usado): `react`,
`next`, `zod`, `mongoose`, `@tanstack/react-query`, `framer-motion`, `sonner`, `lucide-react`,
`date-fns`, `react-hook-form`, `@radix-ui/*`, `@xterm/*`, `pusher`/`pusher-js`, `nodemailer`, `@aws-sdk/*`, `ai` e
`@ai-sdk/*`. As que têm contexto React (Radix, TanStack Query) precisam ser a mesma instância do app:
por isso nunca vêm embutidas. Instale só as dos subpaths que o app importa.

### Tailwind CSS 4

A UI usa os tokens do tema do app (`bg-card`, `text-muted-foreground`, `bg-primary`...). Acrescente a
fonte das classes no CSS global:

```css
@source "../../node_modules/@nandobfer/integracoes/dist";
```

## Subpaths

| Subpath | Conteúdo | Ambiente |
|---|---|---|
| `@nandobfer/integracoes` | contrato (`defineIntegration`, `createIntegrationRegistry`), campos, schemas, agendamento, formato de log, canais | puro |
| `/server` | `createIntegrationsServer`, resolvedor, store, serviço, testes, debug, explorador, agendador e roteador HTTP | servidor |
| `/mongoose` | modelos das coleções da central | servidor |
| `/react` | `IntegrationsProvider`, `IntegrationsCentral`, lista, página, editor padrão, abas, console de debug, explorador | cliente (`"use client"`) |
| `/testing` | runtime em memória, cofre fixo, realtime e logger falsos | testes |
| `/pusher`, `/smtp`, `/storage-s3`, `/gotenberg`, `/github`, `/crons`, `/internal-api`, `/ia` | integrações comuns (+ `/server` e `/react` de cada uma) | — |
| `/telemetria` (+ `/browser`, `/react`, `/server`, `/integration`) | medição de uso, erros e tempo, sem depender da central ([docs](docs/telemetria.md)) | — |
| `/fx-ptax`, `/models-dev`, `/exa`, `/auth`, `/perfix`, `/termos`, `/tema`, `/pagamentos`, `/engramind`, `/planos`, `/landing`, `/guias` | integrações de domínio genérico, com as regras do app injetadas nas opções (+ `/server` e `/react`) | — |
| `/ia/agents`, `/ia/agents/server` | core de agentes: `defineAiAgent`, `runModelChain`, configuração salva (`ai_feature_settings`), disponibilidade e teste do hub "Agentes" | puro / servidor |
| `/modules/<caminho>` | cada módulo de `src/` (ex.: `/modules/integrations/ia/ai/stream`), para importar um módulo específico ou simulá-lo nos testes do app | o do módulo |

O `dist/` não tem bundle: é um arquivo por módulo (`tsc` + `scripts/finalize-dist.mjs`, que põe as
extensões dos imports e o `"use client"` nos módulos de UI). Cada módulo existe uma vez só, então o
estado de módulo é único e o `vi.mock` de um módulo da biblioteca vale também dentro dela.

## Uso no Next.js

```ts
// src/features/integrations/registry/definitions.ts (puro: servidor e navegador)
import { createIntegrationRegistry } from "@nandobfer/integracoes"
import { pusherIntegration } from "@nandobfer/integracoes/pusher"
import { smtpIntegration } from "@nandobfer/integracoes/smtp"
import { aiIntegrationList, aiCostIntegrations } from "@nandobfer/integracoes/ia"
import { exemploIntegration } from "./exemplo"

export const integrationsRegistry = createIntegrationRegistry({
    integrations: [pusherIntegration(), smtpIntegration(), ...aiIntegrationList(), ...aiCostIntegrations(), exemploIntegration],
})
```

```ts
// src/lib/integrations/runtime.ts (servidor)
import { createIntegrationsServer, createSecretBox } from "@nandobfer/integracoes/server"
import { pusherRealtime, pusherServer } from "@nandobfer/integracoes/pusher/server"
import { smtpServer } from "@nandobfer/integracoes/smtp/server"
import { aiCostServerAdapters, aiServerAdapters } from "@nandobfer/integracoes/ia/server"

export const integrations = createIntegrationsServer({
    registry: integrationsRegistry,
    adapters: [pusherServer(), smtpServer(), ...aiServerAdapters(), ...aiCostServerAdapters(), exemploServer],
    connect: dbConnect,
    secretBox: createSecretBox(),
    audit: (entry) => recordAudit(entry),
    logger,
    realtime: { ...pusherRealtime, publishAppEvent },
    authorize: async (request) => (await isOwner(request) ? { id: "local" } : new Response(null, { status: 401 })),
})
```

```ts
// src/app/api/integrations/[[...path]]/route.ts — catch-all OPCIONAL: a raiz GET /api/integrations é a lista.
// Os demais pontos de montagem (ex.: /api/ai/[...path]) usam o catch-all obrigatório.
export const runtime = "nodejs"
export const { GET, POST, PUT, PATCH, DELETE } = integrations.nextHandlers("integrations")
```

```tsx
// src/app/(app)/integracoes/[[...slug]]/page.tsx
<IntegrationsCentral slug={slug ?? []} />
```

Detalhes: `docs/injecao-de-dependencias.md`, `docs/rotas-e-paginas.md` e `docs/registro-abas-e-agentes.md`.
Adoção nos outros apps: `docs/adocao-zaturno.md` e `docs/adocao-dndicas.md`.

## IA (`/ia`): Provedores de IA e Agentes

Duas integrações-mãe (desde a 0.8.0). O app implementa **só os próprios agentes**; provedores, chaveiro, fallback,
consumo e geração vêm da biblioteca. Guia completo: `docs/ia-provedores-e-agentes.md`.

- **Provedores de IA** (`ai_providers`, `/integracoes/provedores-ia`): OpenCode (sessão), Gemini, Anthropic, OpenAI,
  DeepSeek, OpenCode Go, Command Code, JEV e **Vercel AI Gateway**, cada um em `provedores-ia/<provedor>` com
  **Configuração** (chaveiro com várias chaves, rodízio, principal e plano de cobrança), **Modelos** e **Consumo**. Os
  caminhos antigos `ia/<provedor>` redirecionam. Permissões opcionais (`providersPermissions`).
- **Adicionar provedor customizado**: qualquer servidor OpenAI compatible (vários), com página própria em
  `/integracoes/provedores-ia/custom-<slug>`, modelos de `GET {URL base}/models` mais os cadastrados à mão, preço
  opcional por modelo e o mesmo chaveiro. Aparece em todos os seletores de provedor; a exclusão lista onde ele é usado
  (`configureIaServer({ customProviderUsages })`) e os seletores mostram "Provedor removido" depois.
- **Agentes** (`ai`, `/integracoes/ia`): uma aba por agente do app (`aiClientAdapters({ tabs })`) e o atalho para os
  provedores. Core em `/ia/agents`: `defineAiAgent`, `runModelChain`, `loadAgentSettings`/`persistAgentSettings`
  (`ai_feature_settings`), `agentAvailability`, `assertAgentCatalog` e `aiAgentsTester`.
- Servidor: `streamAi`, `prepareModel`, `samplingOptions`, `describeAiError`, `listAiModels`, consumo,
  preços (models.dev, DeepSeek, Command Code, custo informado pelo Go e pelo Gateway), PTAX e custo efetivo por plano.

## Integrações com regras injetadas

Cada módulo traz a definição (ids e chaves de campo estáveis), o teste, as rotas próprias e as telas; o que é regra
do app entra pelas opções do `xxxServer({ ... })` e do `xxxClient({ ... })`, e a definição aceita `permissions`,
`order`, `icon` e textos por override.

O card "Documentação da API" (URL do Swagger e explorador) segue `apiDocs` na definição: `false` esconde o card em
todos os editores (Autenticação, Tema, Termos, Landing Page, Pusher, SMTP e Storage S3 já saem assim); sem o campo,
aparece quando o app não declara `permissions` ou declara a de explorar. O `swaggerUrl` gravado não é apagado. Para
trazer o card de volta numa delas: `extendDefinition(smtpIntegration(), { apiDocs: true })`.

| Módulo | O app injeta |
|---|---|
| `/fx-ptax`, `/models-dev` | nada (o `/ia` reexporta os dois) |
| `/exa` | identidade (`userAgent`) e onde a busca é usada (`usages`) |
| `/auth` | a conta (`passwordReset.accounts`: achar por e-mail e gravar a senha com o hash do app) e o endereço da página de nova senha (`resetUrl`); Auth.js e sessão ficam no app. Ver `docs/auth-esqueci-minha-senha.md` |
| `/perfix` | catálogo, escopos, perfis (globais e por grupo), leitura/gravação do perfil padrão, repositório e identidade |
| `/termos` | armazenamento das versões (`legalStore`) e `slots.renderMarkdown` |
| `/tema` | armazenamento do tema, ativos e `onThemeChanged`; o app aplica a paleta derivada (`deriveTheme` + `themeCss` + `THEME_BRIDGE_CSS`) e o modo Claro/Escuro (ver `docs/tema-derivado.md`) |
| `/planos` | armazenamento da lista (`PlansStore`, com a conversão e a conciliação do app), schema de um plano e dos extras (`plansUpdateSchemaFor`), `onChanged`, formulário do plano, resumo da linha, extras e rodapé do card |
| `/landing` | armazenamento das versões (`LandingStore`), schema e conteúdo de fábrica, resumo da auditoria, campos do rascunho (`Fields`) e prévia (`Preview`); no editor por blocos, o kit (`defineLandingModel`/`defineLandingView`), rascunho, CSS, travas, arquivos, agentes, permissões e as ferramentas MCP (`/landing/mcp`) (`docs/landing-editor.md`) |
| `/guias` | armazenamento dos guias, versões e "já viu" (`GuidesStore`), catálogo de telas e elementos (`guideSchemasFor` + `catalog`), guias de fábrica, `onOpened`, campos de cada passo, prévia do conteúdo e a abertura na tela real |
| `/pagamentos` | gateway (adapter AbacatePay incluso), eventos (`onPaymentEvent`) e o retrato de cobrança do app; o webhook roda na própria requisição e responde 500 na falha |
| `/engramind` | app, identidade, estado e trava, passos da configuração automática, pendências, regra de leitura e rótulos dos canais; `@engramind/client` e `@xyflow/react` são dependências de par opcionais, só deste módulo |

O provider aceita `slots.targetProps(id)` para os destaques de guia do app nos cards dos módulos.

`configurePlanosServer`, `configureLandingServer` e `configureGuiasServer` registram as opções sem criar a central:
as leituras públicas (`getPublicPlans`, `getCurrentLandingContent`, `getCurrentGuide`) rodam fora dela, com o
`logger` injetado. Detalhes em `docs/planos-landing-guias.md`.

## Publicar uma versão

1. Faça as mudanças na `main`, com `pnpm lint && pnpm typecheck && pnpm test`.
2. Atualize `version` no `package.json` e o `CHANGELOG.md`.
3. `pnpm build` e versione o `dist/` no mesmo commit (`chore(release): X.Y.Z`). O CI falha se o `dist/` estiver desatualizado.
4. `git tag vX.Y.Z && git push origin main --follow-tags`. Tags nunca são movidas: correção sai em versão nova.

## Licença

MIT.
