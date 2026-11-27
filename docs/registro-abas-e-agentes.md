# Registro, abas e agentes

## Hub de Inteligência Artificial

`aiClientAdapters(options)` monta o hub e a página de cada provedor. O app declara só o que é dele.

| Opção | O que declara |
|---|---|
| `tabs` | Abas extras do hub (`{ id, label, icon, component }`). O componente recebe `onDirtyChange`. Trocar de aba com alterações pede descarte. |
| `aliases` | Links antigos `?aba=` que abrem outra aba (com `?secao=` opcional). |
| `useHubEffects` | Hook chamado enquanto o hub está aberto, por exemplo o tempo real das abas do app. |
| `providerTabs` | Abas extras por provedor (`{ [provedor]: [{ id, label, icon, component, position }] }`). No Opex, são Controles, Contas e os recursos do OpenCode. |
| `hubPages` | Páginas abaixo do hub, por exemplo `centrais/:id`. |

No servidor, `aiServerAdapters({ hub, providers })` acrescenta rotas, rotinas e ganchos ao hub ou a um provedor, por exemplo as rotas `/api/ai/providers/opencode/...` do app.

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
