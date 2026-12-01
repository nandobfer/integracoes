# Editor por blocos da Landing Page (`/landing`, `editor: kit`)

Desde a 0.12.0 a integração "Landing Page" tem dois modos:

- **Formulário (antigo)**: `landingClient({ Fields, Preview })` + `POST /landing/versions`. Continua igual (Zaturno).
- **Editor por blocos**: `landingClient({ editor })` + `landingServer({ editor })`. A tela da integração vira a
  prévia navegável e editável do **rascunho no servidor**.

## Documento (`schemaVersion: 2`)

```
Documento { schemaVersion: 2, seo{titulo,descricao}, secoes: Secao[] }
Secao  { id, tipo, visivel, rotuloMenu, layout{modo: pilha|grade, colunas{base,lg}}, espacamento{topo,base,gap}, blocos }
Bloco  { id, tipo, origem: fabrica|pessoa|ia|slot, conteudo, estilo, espacamento{antes,depois}, colunas{base,lg} }
```

Todo estilo e espaçamento é **token** (passo da escala, cor da paleta, fonte do kit) ou `null` (= padrão do
componente). Valores por modo: o **Celular** grava `base`, o **Desktop** grava `lg`.

O app descreve o kit com `defineLandingModel` (puro: tipos de seção e de bloco com schema, campos e regras, escala,
cores, fontes, limites, conteúdo de fábrica e `migrar` do formato antigo) e o visual com `defineLandingView`
(`/landing/render`, servidor e cliente). `landingLibraryBlocks()` traz os blocos da biblioteca (título, texto, imagem,
lista, cartões, depoimento, separador, destaque, botão, botão de sessão e slot de código).

### Recursos opcionais do kit (desde a 0.18.0)

Tudo abaixo só vale quando o kit declara; sem eles o editor fica como antes (Zaturno).

- **`normalizar`** (kit) e **`normalizar`** (tipo de bloco): completam um documento v2 gravado num formato anterior do
  kit, na leitura (`storedDocument`, `normalizeLandingDocument`). Idempotentes; o banco não muda.
- **`unico`** (tipo de bloco): no máximo um na página; a biblioteca o esconde enquanto houver um e "Duplicar" some.
- **`problemas(doc)` / `avisos(doc)`**: regras extras (impedem gravar) e avisos extras (não impedem publicar).
- **`menu: { bloco, campo }`**: o menu é a lista desse bloco. A aba Página mostra "Itens do menu" (no lugar de "Nomes
  no menu"), o painel da seção mostra "Nome da seção", toda seção ganha âncora (`anchorId`) e o nome no menu deixa de
  ser obrigatório. `landingVisibleHref(doc, href)` diz se um destino aparece (âncora para seção escondida, não).
- **Campos novos:** `tamanho` (`{ base, lg }` com tokens de `opcoes`, vira `{propriedade}-{token}`; `opcoesPorSecao`;
  `arrastavel` mostra a alça na prévia) e `destino` (seção da página ou endereço). As classes de tamanho entram no CSS
  compilado (`landingDocumentClasses(doc, model)`); o visual usa `landingSizeClassName(model, block, path)`.
- **`landingLibraryBlocks({ tamanhos })`:** largura e alinhamento da imagem, tamanho dos botões e ícone dos cartões.
  O botão usa o campo `destino`.
- **Seções de posição fixa** (`posicao`) sem `obrigatoria` podem sair e voltar; entram no lugar (`sectionInsertIndex`).
- **`movimentos`** (catálogo): página, seções e blocos ganham `movimento` (ver abaixo).

### Movimento (desde a 0.18.0)

```
Documento.movimento? { ativo, rolagemSuave }
Secao.movimento?     { gatilho: ao-carregar|ao-entrar-na-tela, sequencia: escalonada|juntos|nenhuma, intervalo, detalhes }
Bloco.movimento?     { entrada, duracao, atraso, detalhes, interacao, laco }   // "nenhuma" tira o efeito
```

Todo campo `null` = padrão do componente. O kit declara o catálogo (`LandingMotionCatalog`: entradas, durações,
atrasos, intervalos, interações e laços, com `blocos` onde cada efeito cabe, e `regras` para os agentes); cada tipo
de bloco declara o que aceita (`movimento: { entrada?, interacao?, laco?, detalhes?: rótulo }`) e cada seção o rótulo
dos detalhes. O schema só aceita valores do catálogo; as regras recusam efeito que não cabe no tipo. Operação
`set-motion { alvo, id?, campo, valor }` (desfazer, histórico, travas, auditoria `movimento.<alvo>.<id>.<campo>`). O
resumo de publicação conta o movimento (movimento todo `null` não é mudança). O visual lê `block.movimento`,
`section.movimento` e `document.movimento` (`landingBlockMotion`, `landingSectionMotion`, `landingPageMotion`,
`landingMotionEnabled`). No editor: aba "Movimento", "Animações da página" na aba Página, "Movimento…" no menu do
elemento e "Tocar de novo" (`replay(id)`; a ponte expõe `replayKey(id)` e o elemento remonta).

## Servidor

`landingServer({ ...landingEditorContentOptions(model), editor: { model, drafts, css, locks, files, ai, abilities } })`:

| Peça | O que faz |
| --- | --- |
| `drafts` (`mongooseLandingDraftStore`) | rascunho único (`landing_drafts`) com revisão (compare-and-set) e histórico (≤ 200) |
| `css` (`createLandingCssCompiler`) | Tailwind 4 no servidor com a entrada do app; cache por hash (`landing_css`); classes inválidas dos slots viram aviso |
| `locks` (`mongooseLandingLockStore`) | travas por elemento: 30 s sem sinal (sinal a cada 10 s) ou 5 min sem interação; `releaseExpiredLandingEditorLocks` no agendador |
| `files` (`mongooseLandingFileStore`) | imagens (`/api/landing/imagens/<id>`, pública no app, `getLandingImage`) e anexos da IA; DOCX/ODT → PDF |
| `ai` | Designer de bloco e Designer da página (`landingAiCoreSettings`, `mongooseLandingAiStore`, `landingAiFileReader`) |
| `abilities` | `{ ver, editar, ia, publicar }` da pessoa (no Monnalisa, o ramo `landing.*`) |

Rotas (em `/api/integrations/landing/...`): `GET/PATCH draft`, `POST draft/css`, `POST publish`, `POST draft/discard`,
`POST draft/restore`, `GET/POST locks`, `POST locks/heartbeat`, `POST locks/release`, `POST files`, `GET ai`,
`POST ai/block`, `POST ai/page`, `POST ai/proposals/:id/{apply,discard,undo}`. A configuração dos agentes fica em
`landingAiSettingsRoutes()` (`landing-agents/:kind`), para o hub "Agentes".

Regras do servidor:

- `PATCH draft` recebe **operações** (`applyLandingOps`, o mesmo redutor do cliente), confere permissão, travas de
  outras sessões (mover/remover seção confere todos os blocos dela), regras do kit, schema estrito e sanitizador. Nada
  é gravado nem publicado antes das guardas; o evento sai depois de gravar.
- `POST publish` publica **o rascunho gravado** (nunca o payload): revisão diferente → 409; igual à vigente → 400;
  falha no CSS → 422. O CSS fica na versão (`css`, `cssHash`) e `getCurrentLandingPage` o entrega à página pública
  (versões antigas sem CSS são compiladas na hora).
- Slots: `sanitize-html` ao salvar, ao publicar e ao ler. Sem `script`, `on*`, `iframe`, `object`, `embed` nem
  `javascript:`; `href` só `https`, `http`, `mailto`, `tel` ou `#`; `src` só `https` ou as imagens do editor.

## Tempo real

Canal de presença `presence-integration-landing-editor` (o app autoriza com "editar o rascunho" e manda
`user_info { nome, cor }`). Eventos do servidor: `landing-draft-patched`, `landing-draft-reset`,
`landing-draft-published`, `landing-locks-changed`, `landing-ai-changed`. Client events (exigem
`SOKETI_DEFAULT_APP_ENABLE_CLIENT_MESSAGES=true`): `client-cursor { x, y, modo }` e `client-selecao`, no máximo 10/s,
validados ao receber. O `RealtimeChannelHandle` do app ganhou `trigger` e `members` (opcionais).

## Agentes

- **Designer de bloco** (`landing-block-designer`): recebe o tipo e o JSON Schema, o bloco, a seção, o resumo da
  página, os tokens e os anexos; devolve `{bloco}` ou `{recusa, alternativa}`. A resposta é validada (mesmo id, tipo
  igual ou slot, schema, sanitizador). Só as chaves de topo de um bloco (`tipo`, `conteudo`, `estilo`, `espacamento`,
  `colunas`, `movimento`) são lidas da resposta: uma chave a mais (ex.: `secao`, copiada do contexto) fica de fora, com
  log. Se a validação recusar (formato, tipo, schema ou sanitizador), o agente recebe o motivo e a própria resposta e
  tem **uma** rodada de correção (`blockDesignerRepairPrompt`); a recusa explicada pela IA não gasta a rodada. A IA
  trava o elemento até aplicar, descartar ou falhar.
- **Desfecho sempre visível (0.19.0):** a proposta com `erro` (falha, recusa ou geração interrompida) continua na lista
  do editor (`LANDING_AI_OPEN_STATUSES`) até quem pediu fechar; a barra da proposta mostra o motivo (e a sugestão) com
  "Tentar de novo" (reabre o pedido preenchido no mesmo elemento) e "Fechar" (descarta). Trava de IA vencida com a
  proposta ainda trabalhando (o processo caiu no meio) vira `erro` com `LANDING_AI_INTERRUPTED_MESSAGE`; a pronta
  sem o sinal do navegador continua descartada. Cada desfecho (pronta, recusa, falha, cancelado, interrompido) entra
  no histórico do rascunho com o pedido (`acao: "ia"`, `appendLandingHistory`, sem mudar a `revisao`).
- **Designer da página** (`landing-page-designer`): planeja (`alterar`/`criar`/`remover`), espera os elementos
  ocupados ("Aguardando liberação"), trava e delega ao Designer de bloco (até 3 ao mesmo tempo). Blocos com
  `origem: ia` só entram se o pedido os citar e com aceite individual.
- **Aplicar** recalcula sobre o rascunho atual e passa pela mesma gravação. **Desfazer proposta** volta cada bloco ao
  retrato de antes e pula (com aviso) o que alguém alterou depois.
- **Teste do hub "Agentes":** `landingAiAgentsTester()` (para `aiServerAdapters({ agentsTester })`) confere os dois
  agentes na hora: ligado, provedor e modelo, provedor respondendo (`agentAvailability`) e modelo, variante e reservas
  no catálogo (`assertAgentCatalog`), no molde do `aiAgentsTester`.
- Geração pelo core de IA (`streamAi` + `runModelChain`, com reservas e consumo na origem do agente). `streamAi` aceita
  `files` (imagens e PDF como partes da mensagem). Modelo que não lê imagem/PDF é recusado antes de gerar.

## Ferramentas MCP (`/landing/mcp`)

Catálogo sem transporte para o app montar um servidor MCP (o app autentica e passa quem age):

- `landingMcpToolList(abilities)`: descritores para `tools/list` (nome, título, descrição em pt-BR, JSON Schema da
  entrada e anotações `readOnlyHint`/`destructiveHint`), só com as ferramentas liberadas.
- `runLandingMcpTool(name, input, { actor, abilities, clientId })`: confere a capacidade de novo (403), valida a
  entrada (400), chama a mesma função do editor e lança `DomainError` com a mensagem em pt-BR. `clientId` é a sessão
  das travas do cliente MCP.
- Ferramentas: `landing_estado`, `landing_guia_do_editor`, `landing_ler_versao` (ver); `landing_ler_rascunho`,
  `landing_editar_rascunho`, `landing_resumo_para_publicar`, `landing_conferir_estilo`, `landing_restaurar_versao`,
  `landing_enviar_imagem` (editar); `landing_ia_status`, `landing_enviar_anexo`, `landing_pedir_designer_de_bloco`,
  `landing_pedir_designer_da_pagina`, `landing_ver_proposta`, `landing_aplicar_proposta`, `landing_descartar_proposta`,
  `landing_desfazer_proposta` (ia, sempre junto de editar); `landing_publicar`, `landing_descartar_rascunho`
  (publicar). Nenhuma cria acesso nem muda a configuração dos agentes. Publicar e descartar exigem a `revisao` lida:
  se o rascunho mudou depois dela, nada acontece (409 `DRAFT_CHANGED`).
- Propostas pedidas pelo MCP usam `keepAliveMs` (5 min): sem navegador, o servidor renova o sinal das travas da
  proposta enquanto houver interação (`touchLandingProposal`). Só em memória: num reinício, as travas vencem em 30 s e
  o agendador descarta a proposta.
- `landingEditorState`, `restoreLandingDraft` e `discardLandingDraft` são as mesmas funções das rotas da tela.

## Cliente

`landingClient({ editor: { model, view, previewContext, usePreviewContext?, previewClassName? } })`. A prévia roda num
iframe da mesma origem por `createPortal` (media queries reais no Celular), com zoom, Desktop/Celular, tela cheia,
edição no próprio lugar, painel (Elemento, Estilo, Movimento com o catálogo, Página, Histórico, IA), puxadores de
espaçamento com guias e atração corrigida pelo zoom, alça de redimensionar (campos `tamanho` arrastáveis), biblioteca,
mover arrastando, slots, travas, presença e cursores, publicação e descarte.

**Arrastar (desde a 0.18.0):** um fantasma (HTML do bloco) segue o ponteiro, a origem fica esmaecida, a faixa de
encaixe mais perto acende e o fantasma gruda nela a menos de 24 px da tela (sem ímã com movimento reduzido), com o
rótulo "Soltar em Seção X · posição N"; Esc cancela; sensor de teclado. As contas ficam em `react/editor/drag.ts`
(puro).
`landingAiAgentTabs()` dá as abas dos dois agentes para `aiClientAdapters({ tabs })`.

> Nós da prévia pertencem à janela do iframe: `instanceof Element` do documento de fora dá `false`; use `nodeType`.

### Animações na prévia (desde a 0.16.0)

- A prévia mostra o movimento da página como no ar (entradas, filetes, laços). Antes da 0.16.0 o editor deixava todo
  `[data-landing-motion]` parado.
- Switch **"Animações"** na barra, ao lado de "Mostrar editáveis" (também para quem só pode ver), ligado a cada
  abertura do editor (`editor.animations` / `setAnimations`, sem gravar). Pausado, a prévia injeta
  `<style data-landing-motion-off>` (`MOTION_OFF_CSS`). Ao religar, a página da prévia é remontada
  (`editor.animationsRun`) e as entradas tocam de novo; religar no meio de uma edição de texto tira o foco do campo.
- Contrato com o kit do app:
  - `data-landing-motion`: elemento animado (entrada, filete, transição). Pausado: estado final, sem transição nem
    animação CSS (`opacity:1; transform:none; transition:none; animation:none`).
  - `data-landing-motion="loop"`: o que anima em laço contínuo. Pausado: escondido (`display:none`).
- A página da prévia não herda a presença do Framer Motion de fora (o portal zera o `PresenceContext`): um
  `AnimatePresence initial={false}` acima do editor não pula as entradas.
- A prévia de uma versão (Histórico) sempre anima. `PreviewFrame` aceita `motion` (padrão `true`).
- O movimento reduzido do sistema continua por conta do kit (regra CSS do app sobre `[data-landing-motion]`).
