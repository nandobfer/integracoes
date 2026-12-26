# Changelog

## 0.37.1

- **Configuração salva durante uma leitura:** `invalidateStoredIntegrations` descarta também a leitura em andamento. Antes, uma
  leitura iniciada antes de salvar voltava para o cache e a configuração antiga valia por até 30 s.

## 0.37.0

- **Telemetria, mais espaço para séries (DND-147):** `createTelemetryServer` aceita `maxSeries` (padrão 500, até 2.000). A operação do
  catálogo aceita `outcomes`, com os resultados que ela pode ter: só essas séries são publicadas, o navegador não envia os outros e o
  backend recusa o lote que os traga. Sem as duas opções, nada muda.

## 0.36.0

- **Mesma credencial na conferência e na chamada (OPE-277):** `checkOpencodeGoStep` devolve `credential`, a impressão do segredo
  conferido, e nega com o estado novo `changed` quando o segredo foi trocado no mesmo cadastro. `prepareModel` aceita `credential`
  junto de `apiKeyId` e recusa a geração se a chave em uso não for a conferida.

## 0.35.0

- **Chamada dentro da cota do OpenCode Go (OPE-277):** `checkOpencodeGoStep` lê a conta da chave na hora e só libera com "Use
  balance" desligado e o pior custo da chamada dentro do que resta nas três janelas. `prepareModel` ganha `apiKeyId`, que fixa a
  chave do OpenCode Go na geração, sem rodízio nem troca em falha.

## 0.34.0

- **Cobrança além da cota (OPE-277):** `getOpencodeGoExtraUsage` (opção "Use balance" do OpenCode Go) e
  `getCommandCodeExtraUsage` (créditos comprados do Command Code) informam se alguma chave em uso passa a cobrar quando a cota
  da assinatura acaba: `off`, `on` ou `unknown`. O DTO do consumo não muda.

## 0.33.0

- **Telemetria, descoberta de métricas (OPE-283):** `prometheusReader` ganha `metrics(scope)`, com as métricas acumuladas que o
  projeto expôs nas últimas 24 h (tipo, descrição, labels com valores e faixas do histograma), e `sampleRatio(scope, windows)`,
  com a fração das medições do SDK gravada em cada janela. As consultas continuam fixas.

## 0.32.0

- **`ProviderModelCard`:** `fallbacksForAnyProvider` mostra a lista de fallback com qualquer provedor (antes, só com o OpenCode),
  `fallbackVariants={false}` tira a variante dos itens, e `fallbacksDescription`, `description`, `disabled` e `children` ajustam os
  textos, travam o card e acrescentam campos da feature. Sem as props novas, nada muda.
- **`FallbackModelsField`:** `description`, `variants` e `disabled`.

## 0.31.0

- **Telemetria, leitura histórica (OPE-276):** `prometheusReader` ganha `increase` (aumento de uma família declarada no app, por
  janela, com nomes e labels validados), `coverage` (fração de cada janela com coleta) e `oldestSampleAt` (início dos dados
  guardados). `umamiReader` ganha `pageviewSeries` e `eventSeries`, por hora (até 48 h) ou por dia (até 180 dias).
- **Telemetria, observador:** `onMeasurement` em `createTelemetryServer`, chamado a cada medição contada, só com valores do
  catálogo, tempo e release.

## 0.30.3

- **Telemetria, versão da página nas fontes externas (OPE-275):** série nova `app_operation_release_total`, com a label fechada
  `release_age` (`0` a `5` ou `other`), a opção `releaseAge` de `ingest`, `operationsByReleaseAge` no `prometheusReader` e
  `eventsByTag` no `umamiReader`.
- **Telemetria, recusa sem sessão:** um pedido sem sessão responde 401 sem alterar contador. Só entra em `rejectedBy` com
  `previousSession`, a sessão anterior que o app comprovou, e dentro do limite de lotes.

## 0.30.2

- **Telemetria, séries em zero (OPE-275):** as séries de `app_operation_duration_seconds` nascem em zero para cada operação
  do catálogo, resultado e categoria de erro (11 por operação). Antes, o `increase` do Prometheus perdia a primeira medição
  de cada série depois de um deploy.

## 0.30.1

- **Telemetria, leitura por ambiente (OPE-275):** `collectionEnabled` e `operations` do `prometheusReader` recebem
  `{ project, environment }` e filtram as duas labels; antes, dois ambientes do mesmo projeto se somavam. `operations` recebe
  o intervalo `{ startAt, endAt }` no lugar das horas.
- **Telemetria, motivo das perdas:** o lote separa `failed` (transporte) de `refused` (recusa do backend; opcional no
  contrato), e os resumos trazem `rejectedBy`, com os lotes recusados por motivo. Série nova
  `telemetry_client_lost_total{reason="send_refused"}`.

## 0.30.0

- **Módulo Telemetria (OPE-275):** SDK de medição de uso, erros e tempo, independente da central (`docs/telemetria.md`).
  - `/telemetria` (catálogo fechado, contrato do lote, categorias de erro e limites), `/telemetria/browser` e
    `/telemetria/react` (fila, amostragem, novas tentativas, pausa e perdas) e `/telemetria/server` (medição, ingestão
    validada, texto do Prometheus, endpoint privado e resumos por hora).
  - Adaptador opcional `/telemetria/integration` (+ `/server`): interruptor por ambiente, amostragem e leitura do
    Prometheus e do Umami, por chave de API (Umami 3.4.0 ou mais recente) ou usuário e senha.

## 0.29.4

- **Command Code, sessão obrigatória:** toda geração (Chat Completions, Responses e Messages) e o teste de chave enviam
  `CommandCode-Session-Id`, exigido pela Provider API nos planos GOAT, Pro e Max a partir de 23/12/2026 às 23:59 UTC
  (sem ele, HTTP 400 `session_id_required`). O valor é o `session` de `streamAi`/`prepareModel`, o mesmo do OpenCode Go;
  ausente, um id novo por geração. Id fora do formato aceito (ASCII imprimível, até 256) vira o SHA-256 dele.

## 0.29.3

- **Limites do JEV (OPE-269):** `decide()` não barra mais a entrada do JEV pela estimativa local de 4 caracteres por
  token, que recusava entradas aceitas pelo provedor. Os dois limites ficam separados nas capacidades (`maxInputTokens`
  64 mil por requisição; `maxQuestionTokens` 32 mil para o estado com uma pergunta), e a recusa por tamanho
  (`max_tokens_exceeded`) vira uma mensagem própria.

## 0.29.2

- **Modelos de decisão: correções da revisão (OPE-268, rodada 2):**
  - Cancelamento durante o carregamento do catálogo do Gateway não inicia a consulta, e `untilAborted` consome a
    rejeição da promessa recebida mesmo com o sinal já abortado (sem rejeição sem tratamento no Node).
  - `ProviderModelCard`/`ModelPickerField`: com a modalidade salva conhecida, só a entrada da mesma modalidade vale;
    uma falha no catálogo de decisão não empresta mais as variantes do mesmo id em texto.

## 0.29.1

- **Modelos de decisão: correções da revisão (OPE-268):**
  - `decide()` não copia mais o texto do erro do provedor: a mensagem leva só a classe e o status HTTP (o texto podia
    trazer trechos do estado enviado para logs e histórico).
  - A leitura dos limites no catálogo do Gateway respeita o `signal` (`listAiModels(…, { signal })` e
    `untilAborted`): prazo ou cancelamento lança na hora, sem chamar o modelo.
  - Recusa do modelo grava a chamada no consumo com o uso lido da resposta do provedor (a AI SDK lança a recusa antes de
    devolver o resultado), ou com uso e custo `null` quando não há.
  - Preço por faixa de entrada (`AiDecisionLimits.inputPriceTiers`): `gpt-6-luna` a US$ 0,10/M até 272.000 tokens e
    US$ 0,20/M acima (limite 1.050.000); no Gateway, de `pricing.input_tiers`. `decisionCostUsd` usa a faixa alcançada.
  - `useAiModelsByModality`: falha numa modalidade não some com a outra (`partialError`, `retryFailed`); aviso com
    "Tentar de novo" na página do provedor e no seletor.

## 0.29.0

- **Modelos de decisão nos provedores de IA (OPE-268, nandobfer/opex#524):** modalidade `decision` no catálogo
  (`AiModelKind`, `?kind=decision`, `supportsDecisionModels`) para Gemini (`gemini-decision-2`/`-1`, Decisions API
  nativa), OpenAI (`gpt-6-luna`), Vercel AI Gateway (`type: "evaluation"`, ao vivo) e JEV. `AiModelDto.modality` e
  `AiModelDto.decision` (limites, tipos de pergunta, confiança e preço; desconhecido = `null`), com a tabela pura
  `ia/ai/decision-models` (fonte e data de cada valor). Chamada única `decide()` (`ia/ai/decide`, só servidor):
  perguntas e respostas no formato do JEV, limites conferidos antes da chamada, recusa sem lançar, rodízio das chaves e
  consumo por chamada (`ia/ai/record-decision-usage`; o JEV continua em `ai_usage_logs`), devolvendo o `costUsd`.
  `ModelChoice.modality` (o mesmo id em texto e decisão são escolhas diferentes); interface com o selo "Decisão" na
  página do provedor e a prop `modalities` no `ProviderModelCard`/`ModelPickerField` (`useAiModelsByModality`).
  `askJevSystemOne`, `JevQuestion`/`JevAnswer` e `recordJevUsage` seguem exportados.
- **Família AI SDK atualizada (piso das peers sobe):** `ai` ≥ 7.0.189, `@ai-sdk/google` ≥ 4.0.133, `@ai-sdk/openai` ≥
  4.0.130, `@ai-sdk/anthropic` ≥ 4.0.115, `@ai-sdk/deepseek` ≥ 3.0.94, `@ai-sdk/openai-compatible` ≥ 3.0.100,
  `@ai-sdk/gateway` ≥ 4.0.162 — todos sobre `@ai-sdk/provider` 4.0.40. Quem migrar para a 0.29 precisa subir a família
  junto (fixe as versões casadas); quem fica na 0.28 não muda.

## 0.28.0

- **Ferramentas sob demanda e cache de prompt (OPE-267, nandobfer/opex#522):** núcleo genérico do padrão "lista fixa
  com ferramenta-proxy" trazido do Zaturno (ZC-88/ZC-91) em `ia/ai/dynamic-tools/index`: busca tolerante
  (`searchTools`, `oneLineSummary`), bloco das instruções (`dynamicToolsPromptBlock`), orçamento da resposta da busca e
  leitura de esquemas por partes (`budgetedSearchResult`, `schemaParts`, `schemaByNameResult`, `withReadableParts`) e
  cache de esquemas (`cachedSchema`). `ia/ai/prompt-cache`: `cachedInstructions` e `markLastMessageForCache` marcam o
  cache explícito da Anthropic (`cacheControl: ephemeral`) só no envio. Só acréscimos.

## 0.27.3

- **Abas hospedadas, terceira revisão da OPE-263:** o resumo do `HostedIntegrationPanel` sempre tem a linha de
  alteração: "Última alteração em …" com configuração salva e "Usando os valores padrão" sem ela (o servidor não manda
  `updatedAt`). A linha que o skeleton reserva existe nos dois casos, então os cards e o rodapé não sobem quando os
  dados chegam (teste no Chromium em 360 e 1024 px, com e sem configuração salva).

## 0.27.2

- **Abas hospedadas, segunda revisão da OPE-263:**
  - a gravação pendente chega à página no próprio envio (síncrono), não depois da notificação da mutação:
    "Provedores de IA" guarda o estado numa ref e o consulta ao selecionar a aba e também ao confirmar um descarte já
    aberto (recusado com "Aguarde o salvamento terminar para trocar de aba.", a aba e o rascunho ficam). Envio repetido
    durante a gravação é ignorado;
  - o skeleton usa os mesmos textos do painel, invisíveis sob o bloco pulsante (títulos, descrições, rótulos, a linha
    da URL com o Explorar e o texto de ajuda do Swagger, a descrição de cada campo), então quebra as linhas igual em
    qualquer largura: os cards e o rodapé não se movem quando os dados chegam (teste no Chromium em 360 e 1024 px).
    `PUBLIC_FIELDS_DESCRIPTION` exportado pelo `PublicFieldsCard`.

## 0.27.1

- **Abas hospedadas, revisão da OPE-263:**
  - o `HostedIntegrationPanel` mantém a **Documentação da API** (`ApiDocsCard`, pelo mesmo critério do `hasApiDocs`):
    a URL do Swagger salva continua editável e o "Explorar" abre o `ExplorerPane` da integração dentro da aba (o
    voltar retorna ao formulário, com o rascunho);
  - gravação em andamento segura a troca de aba: o painel avisa `onPendingChange` e "Provedores de IA" recusa a troca
    ("Aguarde o salvamento terminar para trocar de aba.") em vez de oferecer um descarte que não cancelaria o PATCH;
  - o skeleton reproduz o painel: resumo no `CardHeaderWithActions` com o espaço do "Testar conexão", Documentação
    da API (quando houver), um campo por campo público e o rodapé (`DETAIL_ACTIONS_CLASS`, exportado pelo
    `DetailActions`).

## 0.27.0

- **Integração hospedada como aba da mãe (OPE-263, nandobfer/opex#512):** campo opcional `hostTab` na definição (com
  `parent`): a integração não tem página própria, `registry.path` devolve `<caminho da mãe>?aba=<hostTab>` e
  `registry.match` redireciona o caminho próprio, os subcaminhos e os `legacyPaths` para lá. A lista leva `hostTab` no
  DTO. `HostedIntegrationPanel` (react) edita a integração dentro de uma aba (resumo com status e "Testar conexão",
  campos, Desfazer/Salvar, skeleton e erro) e, enquanto aberto, o botão de logs do título da página mostra os logs
  dela (`useHostedDebugTarget`; "Logs · <nome>"). O rascunho da página saiu para o hook `useIntegrationDraft`, usado
  pelo `IntegrationEditor` e pelo painel. Constante `HOST_TAB_PARAM` (`TAB_PARAM` passa a reexportá-la).
- **Fontes de custo em Provedores de IA:** `aiCostIntegrations({ inProvidersHub: true })` hospeda "Cotação do dólar
  (PTAX)" e "Preços de modelos (models.dev)" como as abas "Cotação do dólar" (`cotacao-dolar`) e "Preços de modelos"
  (`precos-modelos`) da página "Provedores de IA", ao lado de "Provedores" (padrão). Ids, valores salvos, testers e a
  rotina `fx-ptax-daily` não mudam. Sem a opção, nada muda (a página segue sem abas; Zaturno e subpaths `/fx-ptax` e
  `/models-dev` intactos).

## 0.26.1

- **Evidência da leitura nativa (ZC-85, nandobfer/zaturno-crm#179):** `nativeReadEvidence(steps)` em `ia/server` devolve
  só as páginas que o PROVEDOR comprovou ter lido nos passos da geração — Anthropic `web_fetch` (resultado executado pelo
  provedor, com o texto literal quando a página é texto) e Gemini `url_context` (`urlContextMetadata` com status de
  sucesso, sem texto). O texto escrito pelo modelo nunca conta como leitura.

## 0.26.0

- **Ferramentas nativas de web (ZC-85, nandobfer/zaturno-crm#179):** `nativeWebTools(provider, model)` em `ia/server`
  devolve `{ busca, leitura }` com as ferramentas oficiais da AI SDK de cada provedor — Gemini (`googleSearch` e
  `urlContext`), OpenAI (`webSearch`, sem leitura) e Anthropic (`webSearch_20250305` e `webFetch_20250910`); no Vercel AI
  Gateway, as do provedor de origem pelo prefixo do modelo. Os demais provedores devolvem `null`. Não há tabela de
  modelos: o modelo decide na hora, e a recusa da API fica com quem chama. `nativeWebFamily` diz a família.

## 0.25.3

- **Provedor customizado, erros sem cabeçalhos (OPE-251, nandobfer/opex#490):** o `APICallError` reconstruído da geração
  (corpo customizado ligado) não leva mais nenhum cabeçalho da resposta, nem os de espera (`Retry-After`/`Retry-After-Ms`),
  que podiam ecoar um extra numérico no log do `streamText`; as novas tentativas da AI SDK seguem pelo recuo padrão.

## 0.25.2

- **Provedor customizado, erros reconstruídos sem texto do provedor (OPE-251, nandobfer/opex#490):** com parâmetros extras
  ou o identificador ligados, o `APICallError` da geração vira um novo só com status, `isRetryable` e os cabeçalhos de
  espera numéricos, e a mensagem local "<provedor> recusou a geração (HTTP <status>)."; resposta, demais cabeçalhos e o
  texto livre do provedor (que podiam ecoar o hash ou um extra numérico) saem. Os demais erros ficam com o nome e uma
  mensagem local. Sai a máscara por valor da 0.25.1 (`customRequestSensitiveValues`, `redactCustomRequestValues`).

## 0.25.1

- **Provedor customizado, erros sem os valores do corpo (OPE-251, nandobfer/opex#490):** com parâmetros extras ou o
  identificador ligados, os erros do modelo são limpos na fronteira: o `APICallError` vira um novo com status, cabeçalhos
  e `isRetryable`, sem `requestBodyValues`, `data` nem causa, e com a mensagem e a resposta trocando o hash e os textos dos
  extras por `[valor oculto]`; erros no meio do stream também, e o `request.body` do resultado não segue adiante. O
  `console.error` do `streamText` sem `onError` e o erro entregue ao usuário deixam de carregar esses valores.

## 0.25.0

- **Provedor customizado, corpo da requisição (OPE-251, nandobfer/opex#490):** o diálogo ganha a seção "Corpo da
  requisição", com **parâmetros extras** (objeto JSON de até 8 KB mesclado no corpo de toda geração; chaves do SDK
  recusadas) e o **identificador do usuário final** (`endUserId: { enabled, field }`, padrão `safety_identifier`), sempre
  enviado como SHA-256 em hex. O app decide quem é o usuário final: `endUser` em `streamAi`/`prepareModel`, o gancho
  `configureIaServer({ endUserId })` ou, sem os dois, o id de reserva do provedor (UUID gravado no cadastro). Cadastro
  aditivo em `ai_custom_providers` (`extraBodyJson`, `endUserId`, `fallbackEndUserId`); a auditoria registra só se há
  extras e o nome do campo. Desligado e sem extras, nada muda. Ver `docs/ia-provedores-e-agentes.md`.

## 0.24.2

- **Seletor de provedor, nome do provedor customizado (OPE-250, nandobfer/opex#486):** o `AiProviderTabs` passa a rotular
  cada provedor pelo nome da situação recebida (`providers[].name`, que já traz o nome cadastrado do customizado), com o
  catálogo (`getAiProvider`) só como reserva. No navegador, o catálogo só conhece o nome de um `custom-<slug>` depois de a
  lista de customizados ser lida (tela de Provedores de IA); nas abas dos agentes, abertas direto, o seletor mostrava o slug.

## 0.24.1

- **Provedores de IA, link do provedor customizado (OPE-250, nandobfer/opex#486):** a linha de cada provedor em
  "Provedores de IA" (`AiProvidersTab`) passa a usar o `path` que o servidor manda na lista (`integration.path`, do
  registro ativo, com os filhos dinâmicos), com o registro do app só como reserva, como a `IntegrationList`. O
  registro do navegador não conhece os provedores customizados (`ai_custom_<slug>`): o link saía
  `/<base>/ai_custom_<slug>` e abria a 404, em vez de `/<base>/provedores-ia/custom-<slug>`.

## 0.24.0

- **Landing Page, altura do editor (MON-15, nandobfer/monnalisa#31):** o editor (e o carregando) ocupa exatamente a
  área visível do contêiner que rola a página, medida a partir do próprio topo (`useFillViewportHeight`), no lugar de
  `calc(100dvh - 11rem)`: sem rolagem sobrando nem faixa vazia abaixo da prévia, no desktop e no celular. Carregando e
  editor montado usam a mesma caixa (sem pulo). Mínimo `LANDING_EDITOR_MIN_HEIGHT` = 560 px em `lg` e 400 px abaixo; só
  com a área visível menor que isso a página rola.
- **Landing Page, faixa vazia gigante:** o editor e a área rolável do painel lateral passam a ser `relative`. Antes, o
  `<select>` escondido que o Radix põe ao lado de cada seletor (absoluto) tinha o `<main>` do app como bloco de
  contenção, escapava do `overflow` do editor e esticava a rolagem da página até o fim do conteúdo do painel (no
  Monnalisa, ~740 px vazios a 1440×900 e ~1240 px a 390×844).
- **Central, `formActions` no adaptador de cliente:** `formActions: false` tira o rodapé "Desfazer"/"Salvar" do editor
  padrão (cards que salvam por conta própria e ocupam a tela). `landingClient({ editor })` declara `false`; sem a opção,
  nada muda.
- **`useFillViewportHeight`:** mede antes da pintura (layout effect), arredonda para baixo (meio pixel já fazia a página
  rolar) e remede no quadro seguinte ao `ResizeObserver`/`resize`, na janela do próprio documento do bloco.

## 0.23.0

- **Termos e privacidade, Redator de termos (MON-13, nandobfer/monnalisa#26):** agente próprio que entrevista a pessoa
  (uma pergunta por turno, alternativas clicáveis, "Não sei" sempre presente) e propõe os dois textos com o resumo das
  mudanças e as pendências. `termosServer({ ai })` (`mongooseLegalAiStore`, `termosAiCoreSettings`, `contexto`), rotas
  `termos/ia…`, `termosAiSettingsRoutes()`, `termosAiAgentChecks()`, `reconcileLegalAiSessions()`; no cliente,
  `termosClient({ ai: true })` (botão "Construir com IA", diálogo, comparação lado a lado) e `termosAiAgentTabs()`.
  Pendência bloqueia a publicação (tela, rotas e MCP). Sem `ai`, nada muda.
- **Termos, publicação:** `publishLegalVersion(input, ator, { expectedCurrent, audit })`: 409 `LEGAL_BASE_CHANGED`
  quando a vigente não é mais a base; a origem (`agente`, canal, sessão) vai só para a auditoria.
- **Termos, MCP (`./termos/mcp`):** `termos_estado`, `termos_ler_versao`, `termos_guia_da_entrevista`, `termos_propor`,
  `termos_ver_proposta`, `termos_publicar_proposta` (destrutiva) e `termos_descartar_proposta`, com
  `TermosAbilities = { ver, propor, publicar }`. O MCP não conversa com o agente da tela: entrega o guia da entrevista.
- **IA, core de agentes:** `aiAgentSettingsSchema`/`AI_AGENT_SETTINGS_DEFAULTS`/`AiAgentSettingsDto` em `/ia/agents`
  (a landing reexporta com os nomes antigos), `runAgentText`/`parseJsonAnswer` (`ia/agents/generate`), `agentCheck`
  e a aba genérica `AiAgentSettingsTab` (agora também a dos agentes da landing, sem mudar a tela).
  `landingAiAgentsTester({ extraChecks })` e `landingAiAgentChecks()`. `parseJsonAnswer` tenta primeiro o objeto mais
  externo (Markdown com cercas de código dentro do JSON).

## 0.22.0

- **Autenticação, "Convite por e-mail" (MON-14, nandobfer/monnalisa#27):** aba nova `convite` (liga/desliga, validade
  do link em horas — padrão 168, de 1 a 720 —, assunto, corpo com `{{nome}}`, `{{email}}`, `{{link}}`, `{{validade}}`,
  `{{app}}` e `{{convidadoPor}}`, texto do botão e textos da tela) com pré-visualização. `authServer({ invite })` liga
  `sendInvite` (envio síncrono, nunca lança: `{ sent: false, reason }` com o motivo legível), `getInviteAvailability`,
  `getInvitePublicSettings` e as rotas públicas `auth/invite/{verify,accept}`; convites em `auth_invites` (só o hash,
  consumo atômico, TTL). Tela pública `AcceptInviteForm` com as mesmas peças (`slots`) do "Esqueci minha senha".
- **Autenticação, "Confirmação de cadastro":** aba nova `confirmacao` (liga/desliga, assunto, corpo e texto do botão)
  com pré-visualização; `authServer({ signupEmail: { signInUrl } })` e `sendSignupConfirmation` para o app chamar a cada
  conta nova.
- **E-mails com a marca do app:** `authServer({ emails: { appName, brand } })` e `renderBrandedEmail` (logo para fundo
  claro ou o nome, filete e botão na cor primária com texto de maior contraste; SVG descartado). Rota
  `auth/emails/status` (`view`) para as abas. Auditoria nova: `ENVIAR_CONVITE`, `ACEITAR_CONVITE` e
  `ENVIAR_CONFIRMACAO_CADASTRO`. Sem `invite`/`signupEmail`, nenhuma rota nova e nada muda (Zaturno).

## 0.21.0

- **Central, card "Documentação da API" (MON-12, nandobfer/monnalisa#25):** campo opcional `apiDocs` na
  `IntegrationDefinition`; com `false`, `hasApiDocs` esconde o card (URL do Swagger e botão Explorar) em todos os
  editores (padrão, Autenticação, Crons e Engramind). Sem o campo, o critério continua o de antes. `authIntegration`,
  `temaIntegration`, `termosIntegration`, `landingIntegration`, `pusherIntegration`, `smtpIntegration` e
  `storageS3Integration` saem com `apiDocs: false` (não têm API para explorar). O `swaggerUrl` gravado, a rota do
  explorador e o PATCH não mudam; escondido, o card não envia `swaggerUrl`.
- **Para os apps:** quem não declara `permissions` (ex.: Opex) deixa de ver o card nessas sete integrações; quem
  declara `permissions` sem `explore` já não via. Para manter o card numa delas:
  `extendDefinition(smtpIntegration(), { apiDocs: true })`.

## 0.19.0

- **Central, integração sem teste de conexão (MON-11, nandobfer/monnalisa#20):** novo estado neutro `untested`
  ("Sem teste de conexão", bolinha vazada sem pulso) na lista e no detalhe, calculado na leitura (um `error` antigo
  gravado deixa de valer); `testable` no DTO da lista e do detalhe; fora da verificação periódica; "Testar conexão"
  desabilitado com o motivo e, chamado mesmo assim, responde `untested` sem gravar status; filtro "Sem teste" na
  situação. A falta de teste nunca aparece como falha.
- **Landing Page, Designer de bloco:** resposta com chave a mais no bloco não derruba mais o pedido (só as chaves do
  bloco são lidas); uma rodada de correção com o motivo quando a validação recusa; proposta com `erro` volta à lista do
  editor com "Tentar de novo"/"Fechar" na barra; geração interrompida vira erro visível; pedido e desfecho no
  histórico do rascunho (`appendLandingHistory`). `landingAiAgentsTester()` para o teste do hub "Agentes".

## 0.18.0

- **Landing Page, recursos opcionais do kit (MON-9, nandobfer/monnalisa):** `normalizar` no kit e nos tipos de bloco
  (documento v2 gravado num formato anterior é completado na leitura, `normalizeLandingDocument`); `unico` nos tipos de
  bloco; `problemas`/`avisos` do kit; `menu: { bloco, campo }` (menu como lista: "Itens do menu" na aba Página, "Nome da
  seção" no painel da seção, âncora em toda seção, `landingVisibleHref`); seções de posição fixa não obrigatórias
  saem e voltam no lugar (`sectionInsertIndex`). Sem esses recursos no kit, nada muda (Zaturno).
- **Campos `tamanho` e `destino`:** tamanho por token e modo (`sizeClasses`, `landingSizeClassName`, classes no CSS
  compilado da versão) com alça de redimensionar na prévia; destino de link (seção da página ou endereço, com aviso
  de âncora que não aparece). `landingLibraryBlocks({ tamanhos })`: largura/alinhamento da imagem, tamanho dos botões e
  ícone dos cartões; o botão usa `destino`.
- **Movimento editável:** com `movimentos` (catálogo) no kit, página, seções e blocos ganham `movimento` validado pelo
  catálogo e por onde cada efeito cabe; operação `set-motion`; aba "Movimento" com "Tocar de novo" (remonta só o
  elemento), "Animações da página" e "Movimento…" no menu do elemento; diff, histórico e auditoria; guia do MCP com o
  catálogo; agentes recebem o catálogo e o Designer da página propõe o movimento da página e das seções (aplicar e
  desfazer cobrem o movimento).
- **Arrastar blocos:** fantasma que segue o ponteiro, origem esmaecida, faixa acesa com ímã, rótulo do destino e sensor
  de teclado (`react/editor/drag.ts`).

## 0.17.0

- **Landing Page, ferramentas MCP (`@nandobfer/integracoes/landing/mcp`, MON-7, nandobfer/monnalisa#12):** catálogo
  sem transporte (`LANDING_MCP_TOOLS`, `landingMcpToolList`, `runLandingMcpTool`, `landingEditorGuide`) com as
  mesmas funções da tela e dos agentes: ler o estado, o guia do kit, versões e o rascunho; editar por operações;
  resumo, estilo, restaurar, enviar imagem e anexo; pedir, acompanhar, aplicar, descartar e desfazer propostas dos
  agentes; publicar e descartar o rascunho. A capacidade é conferida em toda chamada.
- **Landing Page, servidor:** `landingEditorState`, `restoreLandingDraft` e `discardLandingDraft` exportados; as rotas
  da tela passam a usá-los (sem mudança de comportamento).
  `discardLandingDraft(deps, actor, { revisao })` e `resetLandingDraft({ revisao })` só trocam o rascunho se ele ainda
  estiver nessa revisão (409 `DRAFT_CHANGED`); `landing_descartar_rascunho` exige `revisao`.
- **Landing Page, agentes:** `requestBlockDesign`/`requestPageDesign` aceitam `{ keepAliveMs }` (pedido sem navegador):
  o servidor mantém o sinal das travas da proposta enquanto `touchLandingProposal` for chamado dentro do prazo; para
  ao aplicar, descartar, desfazer ou num estado final.

## 0.16.0

- **Landing Page, prévia do editor (MON-5):** as animações da página rodam na prévia como no ar (antes, tudo marcado
  com `data-landing-motion` ficava parado). Switch **"Animações"** na barra, ao lado de "Mostrar editáveis", para
  pausar: pausado, o marcado com `data-landing-motion` fica no estado final e o `data-landing-motion="loop"` some
  (`MOTION_OFF_CSS`); religar remonta a página da prévia para as entradas tocarem de novo. `PreviewFrame` ganhou
  `motion` (padrão `true`); o controller, `animations`, `setAnimations` e `animationsRun`. Detalhes em
  `docs/landing-editor.md`.
- A página da prévia não herda a presença do Framer Motion de fora (`PresenceContext` zerado no portal): dentro das
  abas da central (`AnimatePresence initial={false}`), o Framer pulava o estado inicial e as entradas não tocavam.
- **Testes de navegador:** dependências pré-otimizadas no projeto `browser` (`optimizeDeps.include`); descobertas no
  meio da execução, o Vite recarregava o teste e quebrava os seguintes com uma segunda cópia do React.

## 0.15.0

- **Tema, modo padrão do app (MON-8, nandobfer/monnalisa#13):** card "Modo padrão" com Claro, Escuro e Padrão do
  sistema (`OptionTabs`, Salvar confirmado). Vale para quem ainda não escolheu no próprio navegador.
  - Opt-in: `ThemeStore.writeDefaultMode` (e `defaultMode` no `temaServer`) liga a rota `PATCH tema/mode` e os campos
    `modoPadrao`/`modoVersion` em `GET tema/settings`; sem ele, nada muda.
  - Versão otimista própria (`modoVersion`), auditoria e `onThemeChanged`; a versão da cor não muda.
  - A escolha da pessoa vale pelo localStorage ou, sem ele, pelo cookie `tema-modo` (o mesmo que o servidor lê).
  - `mode.ts`: `ThemeModePreference`, `resolveInitialThemeMode`, `readStoredThemeMode`, `readCookieValue` e `themeModeScript(storageKey,
    defaultMode?)` (sem o segundo parâmetro, o comportamento de antes).
  - `ThemeModeDefaultSync` (`/tema/react`): aplica o padrão no navegador, reaplica quando ele muda e acompanha o
    sistema operacional com "Padrão do sistema".

## 0.13.4

- **Landing Page, abas dos agentes em Integrações › Agentes (MON-4, nandobfer/monnalisa#7):**
  - Clicar num provedor conectado o seleciona: a aba passa `onProviderChange` ao `ProviderModelCard` (que não grava o
    campo sozinho) e a troca limpa modelo, variante, agente do OpenCode e reservas.
  - Salvar grava: a aba não tem mais `<form>` próprio. Aninhado no `<form>` do hub, o Chromium não entregava o
    `submit` à raiz do React e fazia o envio nativo (GET com `?instrucoes=`), recarregando a página sem gravar. Salvar
    é `type="button"` e chama o `handleSubmit`.
  - Falha de validação aparece em toast (primeira mensagem) e o "Máximo de tokens" mostra o erro no campo ("Use entre
    256 e 64000 tokens"); falha da API continua em toast.
- **Contrato documentado:** abas do hub `AiHubTab` não podem ter `<form>` próprio; `ProviderModelCard` sem
  `onProviderChange` não grava o provedor.

## 0.13.3

- **Landing Page, travas da IA:** no desfazer da aquisição parcial, a trava própria guardada é conferida de novo no
  instante do desfazer; se venceu enquanto a aquisição dos outros elementos demorava, não volta (a trava da IA é solta).

## 0.13.2

- **Landing Page, travas da IA:** no desfazer da aquisição parcial só volta a trava própria que ainda estava ativa, e
  com o sinal renovado no instante do desfazer; uma trava própria já vencida não é restaurada.

## 0.13.1

- **Landing Page, travas da IA:** ao desfazer uma aquisição parcial (outra sessão pegou um dos elementos), a trava que a
  própria sessão de quem pediu já tinha num elemento (ex.: o selecionado) volta como estava, em vez de ser solta.

## 0.13.0

- **Landing Page, agentes de IA (revisão da MON-2):**
  - `GET landing/ai` e `GET landing/ai/proposals/:id` exigem a capacidade `ia` e só mostram as propostas de quem pediu
    (de outra pessoa: 404). `listOpenProposals` e `getProposal` recebem o id de quem lê.
  - A trava da IA só substitui trava vencida (mesmo prazo das pessoas) e é tudo ou nada: se outra sessão pegou um
    elemento entre a conferência e a trava, as já pegas são soltas e o Designer da página volta a esperar; o Designer
    de bloco responde 409 sem gerar.
  - Enquanto planeja, espera ou gera, o servidor renova o sinal das travas da proposta
    (`LandingLockStore.heartbeatProposal`, `LandingAiOptions.lockHeartbeatMs`); pronta, o navegador de quem pediu
    mantém o sinal. **Quebra para stores próprios:** `LandingLockStore` ganhou `heartbeatProposal`.

## 0.12.0

- **Editor por blocos da Landing Page (MON-2)**, ver `docs/landing-editor.md`. Novo modo `editor` no `landingClient`
  e no `landingServer`: documento por seções e blocos (`schemaVersion: 2`, só tokens), kit do app
  (`defineLandingModel`, `defineLandingView`, `landingLibraryBlocks`), rascunho no servidor alterado por operações
  (`applyLandingOps`, compare-and-set, histórico), prévia num iframe com zoom, Desktop/Celular e tela cheia, edição no
  próprio lugar, estilo de texto, puxadores de espaçamento com guias e atração pelo zoom, biblioteca de blocos, mover
  arrastando, slots de HTML sanitizado (`sanitize-html`), imagens e anexos (`landing_files`), CSS do Tailwind compilado
  no servidor com cache por hash e gravado por versão, publicação do rascunho gravado (409 com revisão diferente) com
  resumo (`diffLandingDocuments`), descartar e restaurar no rascunho.
- **Edição simultânea**: travas por elemento (30 s sem sinal ou 5 min sem interação; `releaseExpiredLandingEditorLocks`
  para o agendador), canal de presença `presence-integration-landing-editor`, avatares, seleção e cursores por client
  events (`RealtimeChannelHandle.trigger`/`members`), desfazer/refazer por sessão com conflito.
- **Agentes**: Designer de bloco e Designer da página (propostas, espera por elementos ocupados, delegação, aceite por
  elemento, desfazer proposta), abas para o hub "Agentes" (`landingAiAgentTabs`, `landingAiSettingsRoutes`).
- `/ia/server`: `streamAi` aceita `files` (imagens e PDF). `/gotenberg/server`: `convertOfficeDocument` (DOCX/ODT →
  PDF pelo LibreOffice).
- Sem quebra: o modo antigo (`Fields`/`Preview` + `POST /landing/versions`) continua igual.

## 0.11.0

- **Tema derivado e modo Claro/Escuro no `/tema`** (extraídos do Zaturno, ZC-3/#186), ver `docs/tema-derivado.md`.
  `deriveTheme(primaria, { defaultPrimary, hueShift? })` gera a paleta inteira a partir de uma cor (marca com contraste
  4,5:1 nos dois modos, neutros na matiz da primária, painel e gráficos); `themeCss` escreve as `--tema-*` e
  `THEME_BRIDGE_CSS` liga os tokens do shadcn (`--background`, `--primary`...) aos dois modos com `light-dark()`.
  Modo da pessoa por cookie/localStorage (`resolveThemeMode`, `themeModeAttributes`, `themeModeScript`) e, no
  `/tema/react`, `useThemeMode` e `ThemeModeToggle`. Utilitários de cor (`contrastRatio`, `hexToOklch`, `oklchToHex`,
  `reachContrast`, `brandFromPair`, `chartPalette`) também saem do `/tema`.
- O editor da cor passa a ter prévia e aviso de ajuste próprios (`ThemePreview`, `deriveTheme(...).adjusted`) quando o
  app não injeta `preview`/`isAdjusted`; `TemaClientOptions.hueShift` acompanha o `deriveTheme` do layout.
- Sem quebra: quem injeta `preview` e `isAdjusted` continua como antes.

## 0.10.0

- **Autenticação em abas e "Esqueci minha senha" (ZC-78)**, ver `docs/auth-esqueci-minha-senha.md`. O `authClient()`
  passa a desenhar o editor em abas: **Geral** (provedores de entrada com interruptores no lugar dos selos e o card
  Sessão), **Google** (Client ID, Client secret e o redirecionamento autorizado) e **Esqueci minha senha**. Chaves de
  sempre: o que já está salvo continua valendo.
- Fluxo de recuperação completo no módulo: campos novos (`passwordReset*`), rotas públicas
  `auth/password-reset/{request,verify,confirm}` (ligadas por `authServer({ passwordReset })`, com a conta do app),
  coleção `auth_password_resets` (só hashes, TTL), limite por e-mail e por IP, envio pelo SMTP, auditoria
  (`SOLICITAR_REDEFINICAO_SENHA`, `REDEFINIR_SENHA`) e os formulários públicos `ForgotPasswordForm` e
  `ResetPasswordForm` com as peças do app por `slots`.
- `PublicFieldsCard` aceita `title`, `description`, `target` e `delay` (padrões de antes).
- Quebra pequena: `AuthMethodsCard` exige `setDraft` (agora tem interruptores). Sem `passwordReset`, nada do fluxo é
  registrado e a recuperação fica indisponível.

## 0.9.0

- **Módulos `/planos`, `/landing` e `/guias` (ZC-76)**, cada um com a definição pura, `/server` e `/react` (ver
  `docs/planos-landing-guias.md`). Ids (`planos`, `landing`, `guides`), campos (`janelaLargura`, `janelaAltura`),
  canais, eventos (`plans-updated`, `landing-published`, `guides-updated`) e códigos de erro estáveis; o armazenamento é
  do app (`PlansStore`, `LandingStore`, `GuidesStore`), sem coleção nova. `configurePlanosServer`,
  `configureLandingServer` e `configureGuiasServer` permitem as leituras públicas sem criar a central.
- **Rascunho de card** no `/react`: `SectionDraftContext`, `useSectionDraftHost` e `useSectionDraft`. O `EditorForm`
  padrão hospeda o rascunho: um card com rascunho próprio entra no mesmo rodapé "Desfazer"/"Salvar" (salva o Geral e
  depois o card, parando no primeiro erro). Sem card com rascunho, nada muda.
- `SortableList` (dnd-kit + TanStack Virtual) no `/react`.
- Sem quebra.

## 0.8.3

- Cabeçalho dos cards com ações (`CardHeaderWithActions`, em `react/ui/card`): decide o leiaute pela largura do próprio
  card (container query `@md`). Estreito, título e descrição ocupam a largura toda e as ações descem para a linha de
  baixo, dividindo a linha; a partir de `@md`, texto à esquerda e ações à direita, como antes. Usado em Provedores,
  Chaves de API, Modelos disponíveis, Provedor customizado e nas seções do Perfix e do Engramind (ZC-77).
- Lista de Provedores de IA: o nome trunca e o selo "Não configurado" não quebra em duas linhas. Sem quebra: os
  consumidores precisam do `@source` do `dist` no Tailwind 4 (já exigido) para gerar as classes `@container`.

## 0.8.2

- Provedor customizado: a criação nunca adota uma configuração órfã (sem cadastro) só porque o slug coincide. Um slug
  com configuração existente conta como ocupado e o provedor novo ganha o próximo sufixo; as chaves antigas (que podem ser
  de outro endpoint) não são enviadas à URL nova. Sem quebra.

## 0.8.1

- Provedor customizado: nenhuma falha na exclusão perde as chaves nem deixa segredo sem tela. O cadastro sai primeiro
  (se falhar, nada muda); se a remoção da configuração falhar, o cadastro é reinserido igual e o provedor volta à lista
  com as chaves; se até isso falhar, a configuração fica guardada (na 0.8.2: com o slug reservado, sem ser adotada por
  um provedor novo).
- Provedor customizado: criações simultâneas com o mesmo nome ganham slugs diferentes (conflito no índice único relê
  os slugs e tenta o próximo sufixo, até 5 vezes; depois, 409 `AI_CUSTOM_PROVIDER_SLUG_CONFLICT`).
- Confirmação da exclusão do customizado: enquanto os usos carregam ou quando a consulta falha, **Excluir** fica
  desabilitado, com **Tentar novamente** (D4: os usos são mostrados antes de excluir). Sem quebra.

## 0.8.0

- **IA em duas integrações (OPE-230):** "Provedores de IA" (`ai_providers`, `/integracoes/provedores-ia`) com os
  provedores, o chaveiro, os modelos, o consumo, o teste e as rotinas de custo; e "Agentes" (`ai`, `/integracoes/ia`), só
  com as abas dos agentes do app (a primeira é a padrão) e o atalho para os provedores. Os ids dos provedores (`ai_*`,
  `ai_custom_*`), os documentos, os canais e os ids das rotinas não mudam: só a mãe e a página. `ia/<provedor>`,
  `ia/custom-<slug>` e `?aba=provedores` redirecionam.
- **Quebra:** `aiIntegrations()` devolve `{ providersHub, agentsHub, providers }` (antes, uma lista com o hub `ai`
  primeiro); `aiIntegrationList()` devolve a lista pronta. A opção `hubDescription` virou `agentsHub: { name,
  description, permissions }`; `providersPermissions` (novo, opcional) vale para o hub e os provedores. O hub `ai` não
  tem mais a aba Provedores nem o teste dos provedores (esse foi para `ai_providers`); o teste dele vem de
  `aiServerAdapters({ agentsTester })`. Hoje só o Opex usa o `/ia`.
- **Vercel AI Gateway** (`vercel-gateway`, `ai_vercel_gateway`, formato do Zaturno): chaveiro, catálogo, conferência da
  chave pelos créditos, geração pelo `@ai-sdk/gateway` (peer opcional novo), custo cobrado por passo (também o de
  tabela, fonte `vercel-gateway-response`), aba Consumo com custo e o card de créditos (`GET
  /api/ai/providers/vercel-gateway/credits`).
- **Core de agentes** (`/ia/agents`, `/ia/agents/server`): `defineAiAgent`, `createAiAgentRegistry`, `providersForAgent`,
  `modelChainOf`, `runModelChain`, `loadAgentSettings`, `persistAgentSettings`, `agentAvailability`, `assertAgentCatalog`,
  `normalizeProviderFields` e `aiAgentsTester`. Modelo `AiFeatureSetting` (`ai_feature_settings`, mesmo formato) em
  `iaModels()`.
- Provedor customizado em uso: gancho `configureIaServer({ customProviderUsages })`, rota `GET
  /api/ai/custom-providers/:slug/usages`, lista de usos na confirmação da exclusão e "Provedor removido" nos seletores.
- Mensagens acionáveis apontam "Integrações › Provedores de IA › X" e "Integrações › Agentes". Guia novo:
  `docs/ia-provedores-e-agentes.md` (inclui o que muda no Zaturno, dndicas e ciliar).
- `legacyPaths` aceita `*` no fim (prefixo do último segmento, ex.: `ia/custom-*`).

## 0.7.4

- `/perfix`: o teste de conexão não lê mais os grupos (`groups`), que dependem da sessão de quem pede. Ele passa a
  usar `getPerfixCatalog()` (novo: permissões, escopos e perfis globais, sem grupos) e funciona na verificação
  periódica do agendador, sem requisição — antes, o app que lia `headers()` em `groups` deixava a integração vermelha a
  cada tick. `getPerfixOverview(context)` (rota `perfix/visao-geral`) continua chamando `groups` com o contexto da
  requisição. Tipo novo `PerfixCatalogDto`; `PerfixOverviewDto` o estende com `empresas`. Sem quebra.

## 0.7.3

- `/engramind`: a rota `engramind/universo-rotulos` com o token do app recusado pelo Engramind (ex.: revogado) responde
  o status e a mensagem em pt-BR do cliente (`clientStatus`, ex.: 409 `ENGRAMIND_AUTH_INVALID`), como o proxy da rede,
  em vez de 500 genérico. A falha nunca vira rede vazia.

## 0.7.2

- **Filtros na lista de integrações:** cartão "Filtros" com o contador de registros, busca local tolerante a erro de
  digitação e sem diferenciar acentos (nome, descrição e id), Origem (Biblioteca/Próprio), Situação da conexão e
  Configuração, tudo na URL (`busca`, `origem`, `situacao`, `config`; valores padrão omitidos). "Em desenvolvimento" só
  entra na busca; sem resultado, estado vazio com "Limpar filtros". A lista das filhas (`parentId`) fica sem filtros.
  Destaque de guia `integrations.filters` pelo `slots.targetProps`. Regra pura em `integration-filters.ts`.
- Componentes de lista exportados: `Search` (lupa, limpar, Enter busca, Esc limpa), `FilterCard` e `ListFilters`
  (busca com pausa de 500 ms, filtros em linha que quebram, Limpar). `FilterGroup` ocupa a linha inteira no celular.

## 0.7.1

- `/engramind`: `labelsFor` e `appUniverseLabels` devolvem `EngramindChannelLabel` (`title`, `hint`, `prefix?`), o formato
  do `ChannelLabel` que a rede do `@engramind/client` usa na aba Memórias (antes o tipo dizia `{ name, description }`
  e os nomes legíveis não chegavam ao universo).
- Mongoose por importação padrão nos models de `/fx-ptax`, `/models-dev` e `/ia`: `models`/`model` não saem como export
  nomeado no ESM do Node, e o app que carrega o `dist` sem bundler (ex.: Vitest) quebrava ao importar o módulo. Teste de
  guarda em `__tests__/compat/mongoose-esm.test.ts`.

## 0.7.0

- **Nove integrações de domínio como módulos**, cada um com definição pura, `/server` e `/react`, ids e chaves de campo
  iguais aos que os apps já gravavam (sem migração de dados) e as regras do app injetadas nas opções:
  `/fx-ptax` (Cotação do dólar, rotina diária e `fx_rates_daily`), `/models-dev` (Preços de modelos e
  `ai_price_catalogs`), `/exa` (cliente, teste e card "Onde é usado"), `/auth` (métodos de entrada, teste no endpoint
  de token do Google), `/perfix` (versão pelo GitHub com cache de 1 h, perfis, escopos e perfil padrão dos novos
  usuários), `/termos` (versões imutáveis com `legalStore` e `slots.renderMarkdown`), `/tema` (cor e marca com
  armazenamento e ativos injetados), `/pagamentos` (contrato do gateway, adapter AbacatePay, webhook na própria
  requisição com 500 na falha, planos e assinaturas injetados) e `/engramind` (configuração automática com trava entre
  instâncias, webhook assinado, pendências, estado e a rede do app só leitura na aba Memórias).
- `/ia` passa a importar PTAX e models.dev dos módulos próprios e os reexporta (sem quebra para quem usa `/ia`).
- **Campo privado sem o lápis:** a edição abre só pelo campo inteiro (clique, Enter ou Espaço); o motivo de bloqueio
  vai para o próprio campo (dica e `aria-disabled`). **Quebra para testes do app:** não existe mais o botão
  "Substituir"/"Definir"; o campo é o `role="button"` com o rótulo "Substituir <campo>"/"Definir <campo>".
- `slots.targetProps(id)` no `IntegrationsProvider` para os destaques de guia do app nos cards dos módulos.
- Dependências de par opcionais `@engramind/client` e `@xyflow/react`, usadas só por `/engramind`.
- Teste de fronteira: a definição e a tela de cada módulo novo não importam código de servidor.

## 0.6.0

- **Permissões por ação na lista e no detalhe:** hook opcional `IntegrationsServerDeps.permissions(request)` (verificador
  `(action, definition) => boolean`). A lista traz só as integrações que a pessoa vê; o detalhe ganha
  `capabilities` (`edit`, `explore`, `test`, `logs`, `run`, `reveal`, `FULL_CAPABILITIES` sem o hook), calculadas no
  servidor. O editor recebe `readOnly` e `capabilities` (`IntegrationEditorFormProps`); a lista esconde teste e logs de
  quem não pode e o `CronJobsCard` aceita `canRun`.
- **Revelar campo privado:** ação `reveal` (padrão: a de `edit`) e `POST /:id/secrets/:key/reveal`, com o valor do
  banco ou do ambiente, `Cache-Control: no-store`, auditoria `REVELAR_SEGREDO` e log sem o valor; campos `managed` e de
  chaveiro são recusados. `SecretValueInput`: o campo inteiro abre a edição (Enter/Espaço, foco e cursor no fim) e o
  olho ("Visualizar"/"Ocultar") mostra o valor só no estado do componente.
- **404 do app:** `slots.notFound` no `IntegrationsProvider` (`IntegrationNotFound` como padrão).
- **Abas no caminho do app:** `tabRoute` no `IntegrationsProvider` (hook do app para a aba da integração; subcaminho
  depois da aba cai na página da integração).
- **Chaveiro em rodízio:** `SecretFieldDef.keyRingRotation` (sem chave principal: vale a primeira chave em uso pela
  ordem de cadastro; vazio cai no ambiente; cadastradas sem uso deixam o segredo vazio).
- **Janela de horário nas rotinas:** `schedule.window` (`start`/`end`), aplicada pelo agendador (operação de
  persistência `cronStates.defer`) e editada no `ScheduleEditor`/`CronJobsEditor`.
- **Rotas de adaptador com `*`** no fim do caminho (resto em `params["*"]`, sem decodificar) para proxies.
- `IntegrationsServerDeps.configCacheTtlMs` (validade do cache das configurações; `0` relê sempre).
- `DetailHeader`/`DetailActions` exportados para os editores do app e `parentId` no `IntegrationList`.
- **Quebra:** a UI usa o pacote único `radix-ui` (dependência de par) no lugar dos `@radix-ui/react-*` separados.

## 0.5.0

- **Integração Gotenberg (PDF)** (`/gotenberg` e `/gotenberg/server`): `gotenbergIntegration()` (id `gotenberg`,
  campos `url`, `timeoutSeconds` 5–120 s com padrão 30, `urlTtlMinutes` 1–1440 min com padrão 15 e `urlTtlMaxMinutes`
  1–10080 min com padrão 60; sem segredos; textos do campo URL e descrição injetáveis), `gotenbergUrlTtlMinutes()`
  (validade das URLs dos documentos: vale a menor entre a máxima e a padrão, com teto do consumidor), o cliente
  (`convertHtml`, `screenshotHtml`, `gotenbergHealth`, `gotenbergTarget`; erros `DomainError` `GOTENBERG_NOT_CONFIGURED`,
  `GOTENBERG_TIMEOUT`, `GOTENBERG_UNREACHABLE` e `GOTENBERG_FAILED`; debug sem o conteúdo do HTML) e `gotenbergServer()`,
  cujo teste de conexão confere o `/health` (Gotenberg e Chromium) e converte um HTML mínimo em PDF dentro do tempo
  limite. Compatível com a integração `gotenberg` que o Opex já gravava (mesmo id e chaves).

## 0.4.0

- **Persistência injetável:** `IntegrationsServerDeps.persistence` (`IntegrationsPersistence`: `configs`, `keyRing`,
  `statuses`, `logs`, `cronStates`, `apiTokens`). O PATCH, o chaveiro, o status dos testes, os logs de debug, o
  agendador e os testadores passam só por ela. Sem injeção, vale `mongoosePersistence()` (`/mongoose`), com as
  coleções de sempre; `memoryPersistence()` (`/testing`) guarda tudo em memória e `extendPersistence()` troca só
  algumas operações. Os dados de IA usam `configureIaServer({ models })`, com os modelos Mongoose como padrão.
- **Removido:** `IntegrationsServerDeps.loadConfigs` (use `persistence`, ex.: `extendPersistence({ configs: { list } })`).
- **Ícone e ordem no contrato:** `IntegrationDefinition.icon` (nome registrado em `IntegrationsProvider icons` ou URL de
  imagem) e `order` (ordenação estável do registro). A lista e o cabeçalho mostram o ícone (`IntegrationIcon`), e
  `IntegrationListItemDto.icon` leva o ícone pela API.

## 0.3.0

- **Sem ambiente nem modo debug.** Saem `defaultEnvironment` e `debugEnv` de `IntegrationDefinition`,
  `IntegrationEnvironment`/`INTEGRATION_ENVIRONMENT_LABELS`, os campos `environment`/`debugMode` dos DTOs e do
  PATCH (o schema estrito recusa os dois), o `GeneralCard`, o `EnvironmentBadge` e o `DEBUG_DISABLED_REASON`.
- **Debug sempre ativo:** `integrationDebug(id)` registra todo evento (console, `integration_logs` e realtime);
  a opção `{ always }` saiu. O botão de logs fica sempre disponível na lista, no submenu e na página.
- **Origem do adaptador:** `IntegrationDefinition.source` (`library` | `app`), `defineLibraryIntegration`,
  `integrationSource()`, `INTEGRATION_SOURCE_LABELS` e o campo `source` em `IntegrationListItemDto`. A lista
  mostra o `SourceBadge` ("Biblioteca" ou "Próprio") no lugar do badge de ambiente.
- **Compatibilidade de banco:** documentos novos gravam `LEGACY_DOC_DEFAULTS` (`environment: "externo"`,
  `debugMode: false`) para versões anteriores que leem o mesmo banco; nenhum dado é apagado.
- **Migração:** remova `defaultEnvironment`/`debugEnv` das definições do app e o `GeneralCard` das telas
  próprias; `IntegrationRowActions` não recebe mais `integration`.

## 0.2.4

- README: instalação pela versão estável atual (antes apontava para a `v0.1.0`) e o nome real da coleção das rotinas,
  `integration_cron_jobs` (o mesmo do Opex).

## 0.2.3

- Documentação e exemplo: o ponto de montagem `integrations` usa o catch-all **opcional** do Next
  (`src/app/api/integrations/[[...path]]/route.ts`), porque a raiz `GET /api/integrations` é a lista da central. Com o
  obrigatório (`[...path]`) a raiz cai fora da rota e a central mostra "Não foi possível carregar as integrações.".
  Pontos de montagem sem rota na raiz continuam com `[...path]`.
- Teste do roteador para a raiz (sem segmentos e com `params` sem `path`).

## 0.2.2

- `configureIa({ userAgent: { name, url? } })`: o `User-Agent` das chamadas ao OpenCode Go e ao Command Code identifica o app consumidor; sem configuração vale a identidade neutra da biblioteca (`integracoes (...)`). Saem as constantes `OPENCODE_GO_USER_AGENT`/`COMMAND_CODE_USER_AGENT` (agora `opencodeGoUserAgent()`/`commandCodeUserAgent()`).
- Mínimos das dependências de par ajustados às versões validadas (e usadas nos testes da biblioteca): `@aws-sdk/*` 3.1149.0, `@tanstack/react-query` 5.104.1, `@tanstack/react-virtual` 3.14.13, `mongoose` 9.11.0, `react-hook-form` 7.89.0, `@hookform/resolvers` 5.9.1 e `recharts` 3.10.1.

## 0.2.1

- `aiTextProviderIdWith(mensagem)` e `aiProviderIdIn(lista, { error })`: a mensagem de recusa do provedor vem do app.
- Comentários da UI de debug sem referência a fontes específicas do Opex.

## 0.2.0

- `dist/` sem bundle (um arquivo por módulo) e o subpath `./modules/*` para cada módulo de `src/`.
- Radix como dependência de par: os diálogos do app e da biblioteca dividem o mesmo contexto.
- Provedores customizados entram em todo seletor de provedor de texto; schemas de provedor com padrão (JSON Schema das ferramentas).
- Executor das rotinas pelo adaptador em qualquer bundle do app; `useIntegrationDetails`; teste de conexão com testadores injetáveis no health check.
- SMTP, Storage S3 e Pusher separam o cliente (`mailer`, `client`, `connection`) do teste de conexão.
- `dynamicIdPattern` nos adaptadores com filhos dinâmicos (id fora do padrão não consulta o banco).
- Lista e página da integração usam o registro do app quando a API não manda o caminho ou a definição.
- `DomainError` no núcleo (puro) e reconhecido também quando vem do app; os modelos são importados uma vez só.

## 0.1.2

- O CSS do xterm entra sob demanda junto com o terminal: o `/react` importa no Node ESM sem loader de CSS.

## 0.1.1

- Imports `next/link.js` e `next/navigation.js`: o `dist` resolve no Node ESM (Vitest dos apps) sem inline.
- Entradas React sem treeshake: o `"use client"` fica no topo de cada arquivo do cliente.

## 0.1.0

- Primeira versão, extraída da central de Integrações do Opex (OPE-212).
- Contrato único de adaptador (definição pura, servidor e cliente), registro com caminhos próprios, caminhos legados, filhas e integrações dinâmicas.
- Servidor: resolvedor banco → ambiente → padrão, cofre AES-256-GCM compatível, serviço, teste de conexão, debug ao vivo, explorador OpenAPI, agendador com lease e roteador HTTP por ponto de montagem.
- Cliente: `IntegrationsProvider`, `IntegrationsCentral` (lista, página, editor padrão, abas, console de debug, explorador) com cópias próprias dos componentes de UI.
- Integrações comuns: Pusher/Soketi, SMTP, Storage S3, GitHub, Crons, API interna e Inteligência Artificial (8 provedores, chaveiro com rodízio e plano de cobrança, consumo, preços, PTAX, models.dev).
- Provedores customizados OpenAI compatible: vários, com página própria, modelos de `/models` mais os manuais e preço opcional por modelo.
- `/testing`: runtime em memória para os testes dos apps.
