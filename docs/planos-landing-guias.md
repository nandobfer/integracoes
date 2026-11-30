# Planos, Landing Page e Guias

Três módulos com a mesma forma (0.9.0): a definição pura na raiz, o servidor em `/server` e as telas em `/react`. Os
ids, os campos, os canais (`private-integration-<id>`), os eventos e os códigos de erro são estáveis; o armazenamento
é do app (nenhuma coleção nova). O que é regra do app entra por injeção.

## Registro sem a central

Cada módulo guarda as opções em `configureXServer(options)`; o adaptador `xServer(options)` chama a mesma função.
Leituras feitas fora das rotas da central (página pública, exibição do guia na tela) funcionam só com o arquivo de
opções do app importado, sem criar a central. Sem a central, o log vai para o `logger` injetado.

```ts
// src/features/landing/services/module.ts (app)
export const LANDING_MODULE_OPTIONS: LandingServerOptions<LandingContent> = { store, contentSchema, storedContentSchema, defaultContent, auditDetails, publisherNames, logger }
configureLandingServer(LANDING_MODULE_OPTIONS)
```

## `/planos` (id `planos`)

- **Raiz**: `planosIntegration`, `plansListSchemaFor(plan)` (ao menos um plano, exatamente um padrão ativo, no máximo
  um "Mais escolhido", ids únicos), `plansUpdateSchemaFor({ plan, extras })`, `upsertPlan`, `reorderPlans`.
- **Servidor**: `planosServer({ store, updateSchema, onChanged, toPublic, auditEntity, auditEntityId, texts })`.
  `PlansStore.read()` devolve o estado normalizado (`planos`, `version`, `extras`); `write(next, actorId)` grava se a
  versão ainda é a lida (`applied: false` = 409 `VERSION_CONFLICT`) e devolve o estado relido (`before`). A conversão
  do formato antigo e qualquer conciliação (ex.: produtos no gateway) ficam no store. Extra `undefined` mantém o
  gravado. Rotas: `GET|PUT planos/settings`. `getPublicPlans()` nunca lança.
- **Telas**: `planosClient({ updateSchema, emptyPlan, summary, PlanForm, Extras, Footer, UnsavedGuard, texts })`. A lista
  grava pelo rodapé único da página (rascunho de card, `useSectionDraft`).

## `/landing` (id `landing`)

- **Raiz**: `landingIntegration`, `landingPublishSchemaFor(contentSchema)`, `sameContentBySchema`.
- **Servidor**: `landingServer({ store, contentSchema, storedContentSchema, defaultContent, same, auditDetails,
  publisherNames, onPublished, auditEntity })`. Publicar: 400 `LANDING_UNCHANGED` (igual à vigente ou, sem publicação,
  ao de fábrica), 409 `VERSION_CONFLICT`. `getCurrentLandingContent()` nunca lança: versão inválida ou banco fora do ar
  = conteúdo de fábrica. Rotas: `GET|POST landing/versions` (`?versao=N`).
- **Telas**: `landingClient({ publishSchema, defaultContent, Fields, Preview, UnsavedGuard })`: rascunho com "Voltar para
  a vigente", publicar com confirmação, histórico com "Ver" e "Restaurar".

## `/guias` (id `guides`)

- **Raiz**: `guiasIntegration` (campos `janelaLargura` e `janelaAltura`, `GUIDE_WINDOW`), `GUIDE_LIMITS`,
  `GUIDE_MESSAGES`, `guideSchemasFor({ isRoutePattern, isDestination, targetExists })`, os DTOs e as funções do conteúdo.
- **Servidor**: `guiasServer({ store, catalog, schemas, ensureFactory, onOpened, auditEntity })`. Toda mutação manda a
  `rev` lida (409 `VERSION_CONFLICT`); publicar com falha ao gravar a versão devolve o guia ao estado lido. Exibição:
  `getCurrentGuide` (cadeia de rotas do catálogo, nunca lança), `getRuntimeGuide`, `markGuideOpened` (grava "já viu" e
  chama `onOpened`) e `reportMissingTargets`. Rotas: `guides/elementos`, `guides/rotas`, `guides/guias`,
  `guides/guias/:id`, `…/rascunho`, `…/versoes`, `…/versoes/:versao` e `…/ativar`. O aviso de `ensureFactory` aparece na
  lista e no teste.
- **Telas**: `guiasClient({ schemas, StepFields, ContentPreview, preview, UnsavedGuard, newStepId, texts })`: lista com o
  filtro de situação na URL (`?situacao=`, `?guia=`), detalhe, editor, publicação, histórico, ativar e arquivar.
