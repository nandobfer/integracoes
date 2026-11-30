# Registro, abas e agentes

## Hubs de IA: Provedores de IA e Agentes

`aiClientAdapters(options)` monta o hub "Provedores de IA" (lista e provedores customizados), a página de cada provedor e
o hub "Agentes". O app declara só o que é dele. Guia completo: `docs/ia-provedores-e-agentes.md`.

| Opção | O que declara |
|---|---|
| `tabs` | Abas do hub "Agentes", uma por agente (`{ id, label, icon, component }`); a primeira é a padrão. O componente recebe `onDirtyChange`. Trocar de aba com alterações pede descarte. `?aba=provedores` leva a "Provedores de IA". |
| `aliases` | Links antigos `?aba=` que abrem outra aba (com `?secao=` opcional). |
| `useHubEffects` | Hook chamado enquanto o hub está aberto, por exemplo o tempo real das abas do app. |
| `providerTabs` | Abas extras por provedor (`{ [provedor]: [{ id, label, icon, component, position }] }`). No Opex, são Controles, Contas e os recursos do OpenCode. |
| `hubPages` | Páginas abaixo do hub "Agentes", por exemplo `centrais/:id`. |

No servidor, `aiServerAdapters({ hub, agentsTester, providersHub, providers })` acrescenta rotas, rotinas e ganchos ao hub
"Agentes" (`hub`), o teste dele (`agentsTester`, ex.: `aiAgentsTester` de `/ia/agents/server`), extensões do hub
"Provedores de IA" (`providersHub`) ou a um provedor (`providers`), por exemplo as rotas `/api/ai/providers/opencode/...` do app.

## Crons

As rotinas são declaradas pelas integrações (`cronJobs` + `jobs`). A tela de Crons só liga, desliga e ajusta o agendamento. Cada rotina pode declarar estas capacidades:

| Capacidade | Efeito |
|---|---|
| `scope` | Escolher "Só pendentes" ou "Todas". |
| `retentionDays` | Definir os dias sem interação nas limpezas. |
| `integration` | A rotina some com a integração ativável desligada. |

`cronsClient({ tabs })` acrescenta abas próprias à página de Crons.

## API interna

`internalApiIntegration({ specPath })` aponta para a especificação OpenAPI servida pelo app. Os tokens de sistema e o catálogo de escopos são do app: ele os declara como cards (`internalApiClient({ cards })`) e como rotas do adaptador.
