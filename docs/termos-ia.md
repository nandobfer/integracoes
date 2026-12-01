# Termos e privacidade: Redator de termos ("Construir com IA") e MCP

A partir da 0.23.0 (MON-13, nandobfer/monnalisa#26), a integração **Termos e privacidade** (`/termos`) tem um agente
próprio, o **Redator de termos**. Ele entrevista a pessoa sobre o site e propõe a nova versão dos termos de uso e da
política de privacidade. Quem publica é sempre a pessoa, pela versão imutável de sempre.

## Decisões do dono (01/12/2026)

- **Pendência bloqueia a publicação.** "Não sei" vira pendência e o agente não inventa o dado. Enquanto houver
  pendência, **Publicar** fica desabilitado com o motivo, e o servidor recusa (409 `LEGAL_AI_PENDING`) na tela, nas
  rotas e no MCP.
- **Uma pergunta por turno.**
- **O MCP não conversa com o agente da tela.** Ele entrega o guia da entrevista (as mesmas instruções, temas e
  contratos), e a IA externa entrevista a pessoa na própria conversa e propõe.

## Ligar no app

```ts
// servidor
termosServer({
    ...opcoesDeSempre,
    ai: { store: mongooseLegalAiStore(), ...termosAiCoreSettings(), contexto: "Nome do app: X. Endereço público: https://…" },
})
...aiServerAdapters({
    hub: { routes: [...landingAiSettingsRoutes(), ...termosAiSettingsRoutes()] },
    agentsTester: landingAiAgentsTester({ extraChecks: [termosAiAgentChecks()] }),
})
// agendador (reconciliação de turnos órfãos)
await reconcileLegalAiSessions()

// cliente
termosClient({ ai: true })
aiClientAdapters({ tabs: [...landingAiAgentTabs(), ...termosAiAgentTabs()] })
```

Sem `ai` no servidor e sem `ai: true` no cliente, nada muda (Zaturno).

## Contrato

O contrato fica em `termos/ai-contract.ts`, que é puro e é reexportado por `@nandobfer/integracoes/termos`.

- **Pergunta (`legalAiQuestionSchema`):**
  - campos: `tema` (`LEGAL_AI_TOPICS`), `pergunta` (até 300 caracteres), `contexto` (até 600), `tipo`
    (`unica` | `multipla` | `texto`), `opcoes` (2 a 8 nas de escolha), `textoLivre { permitido, rotulo? }` e
    `retomaPerguntaId?`;
  - o servidor gera o id (16 hex);
  - o servidor tira qualquer "não sei" do modelo e acrescenta `nao-sei` por último em toda pergunta, inclusive nas de
    texto.
- **Resposta (`legalAiAnswerSchema`):** `{ perguntaId, opcoes, texto }`. Regras:
  - "Não sei" é exclusivo;
  - na escolha única, uma opção ou só o texto, quando a pergunta aceita texto livre;
  - na múltipla, uma opção ou mais;
  - na de texto, o texto ou "Não sei";
  - qualquer outra combinação dá 400.
- **Ação do turno (`legalAiActionSchema`):** `{ acao: "perguntar", comentario?, pergunta }` ou
  `{ acao: "propor", termosDeUso, politicaPrivacidade, resumo[1..20], pendencias[≤30] }`.
  - Uma resposta fora do formato recebe uma rodada de correção com o motivo.
  - Na segunda recusa, a sessão vai para `erro` e a tela oferece "Tentar de novo".
  - Depois de 40 perguntas, o agente precisa propor.
- **Pendências:** são a união de duas fontes:
  - respostas "Não sei" ainda abertas (a última resposta à pergunta de origem, ou às re-perguntas dela, é
    "Não sei");
  - pendências declaradas pelo agente.
- **Instruções:** `legalAiInstructions()` e `LEGAL_AI_INSTRUCTIONS_VERSION`, gravada em cada sessão. A tela recebe também
  o contexto do app, as instruções extras da aba e o formato da resposta.

## Sessões (`legal_ai_sessions`)

- **Dono e canal:** cada sessão tem um dono (a conta ou `token:<id>`) e um canal (`tela` ou `mcp`). Existe uma sessão
  aberta por dono e canal. Para qualquer outra pessoa, a sessão não existe (404).
- **Estados:** `pensando`, `aguardando`, `proposta`, `erro`, `publicada` e `descartada`.
- **Turno:** roda numa promessa do processo, com teto de 5 min (`turnTimeoutMs`). Depois do abort, o turno ainda tem
  uma folga de 10 s (`abortGraceMs`) antes de ser fechado.
- **Cancelar:** a sessão vai para `erro` com "Pedido cancelado…".
- **Reconciliação:** um `pensando` sem turno vivo há mais de 30 s vira `erro` ("A geração foi interrompida…"). Isso
  acontece na leitura e em `reconcileLegalAiSessions()`.
- **Gravações:** as gravações do turno usam guarda de status, turno e revisão.
- **Tempo real:** o evento é `legal-ai-changed` em `private-integration-termos`, com payload `{ sessaoId }`.

## Publicar e descartar

- `publishLegalVersion(input, ator, { expectedCurrent?, audit? })`:
  - devolve 409 `LEGAL_BASE_CHANGED` quando a vigente não é mais a base;
  - `audit` (`{ origem: "agente", canal, sessaoId }`) entra só no `depois` da auditoria `PUBLICAR`;
  - o modelo das versões não muda;
  - continuam valendo o 400 `LEGAL_UNCHANGED` e o 409 `VERSION_CONFLICT`.
- `publishLegalAiSession` confere, nesta ordem: `proposta`, a mesma `revisao` (409 `LEGAL_AI_REVISION`), nenhuma
  pendência (409 `LEGAL_AI_PENDING`), texto diferente da vigente (400) e a base (409).
- O descarte não grava versão. Ele audita `TermosProposta/DESCARTAR` só com o resumo. Uma proposta pelo MCP audita
  `CRIAR`/`ATUALIZAR`.

## Rotas

| Rota | Efeito |
| --- | --- |
| `GET termos/ia` | `{ disponivel, motivo, sessao }` |
| `POST termos/ia/sessoes` `{ recomecar? }` | começa (ou devolve a aberta) |
| `POST termos/ia/sessoes/:id/respostas` | responde a pergunta pendente |
| `POST termos/ia/sessoes/:id/pendencias` `{ respostas[] }` | responde pendências e pede nova proposta |
| `POST termos/ia/sessoes/:id/ajuste` `{ pedido }` | pede ajuste na proposta |
| `POST termos/ia/sessoes/:id/cancelar` e `/tentar-de-novo` | cancela ou repete o turno |
| `POST termos/ia/sessoes/:id/publicar` `{ revisao, notas }` | publica (201) |
| `POST termos/ia/sessoes/:id/descartar` | descarta |
| `GET/PUT termos-agentes/redator` | configuração do agente (hub "Agentes") |

## MCP (`@nandobfer/integracoes/termos/mcp`)

- **Capacidades:** `TermosAbilities = { ver, propor, publicar }`. Publicar só vale junto de propor.

| Ferramenta | Capacidade | Anotação |
| --- | --- | --- |
| `termos_estado` | ver | leitura |
| `termos_ler_versao` `{ versao? }` | ver | leitura |
| `termos_guia_da_entrevista` | ver | leitura |
| `termos_propor` | propor | escrita |
| `termos_ver_proposta` `{ propostaId }` | propor | leitura |
| `termos_publicar_proposta` `{ propostaId, revisao, notas? }` | publicar | **destrutiva** (aprovação humana no app) |
| `termos_descartar_proposta` `{ propostaId }` | propor | escrita |

- **Conversão das entradas:** explícita, `z.toJSONSchema(…, { io: "input" })`.
- **Restrições:** nenhuma ferramenta cria acesso, conversa com o agente da tela ou muda a configuração do agente.

## Tela

- **Card dos termos:** com `ai: true`, ganha "Construir com IA". O botão fica desabilitado, com o motivo em texto ligado
  por `aria-describedby`, no somente leitura e com o agente indisponível.
- **Diálogo (`LegalAiDialog`):** traz a conversa, a pergunta estruturada (`LegalAiQuestion`, com radio e checkbox
  nativos, "Não sei" exclusivo e Ctrl/Cmd+Enter) e a revisão (`LegalAiProposalReview`). A revisão tem:
  - resumo e pendências com "Responder";
  - comparação lado a lado com a vigente;
  - "Pedir ajuste";
  - "Descartar" e "Publicar nova versão", ambos com confirmação.
- **Aba do agente:** `termosAiAgentTabs()` usa a aba genérica `AiAgentSettingsTab` do core de IA, que agora também é a
  aba dos agentes da landing.
