# Telemetria

SDK de medição de uso, erros e tempo, no navegador e no servidor. Funciona sem a central de integrações, sem Mongoose e
sem React. O navegador fala só com o backend do próprio app; o Prometheus lê os totais numa porta privada.

| Entrada | Conteúdo |
|---|---|
| `/telemetria` | Catálogo, contrato do lote, categorias de erro, limites e percentis |
| `/telemetria/browser` | Cliente do navegador: fila, amostragem, envio, pausa e perdas |
| `/telemetria/react` | `useTelemetryClient`, `TelemetryProvider` e `useTelemetry` |
| `/telemetria/server` | Medição, ingestão, texto do Prometheus, endpoint privado e resumos por hora |
| `/telemetria/integration` e `/telemetria/integration/server` | Adaptador opcional da central, com leitores do Prometheus e do Umami |

## 1. Catálogo

Toda operação medida é declarada. O navegador não consegue criar nomes, e um lote com campo fora do contrato é recusado.

```ts
import { defineTelemetryCatalog } from "@nandobfer/integracoes/telemetria"

export const catalog = defineTelemetryCatalog([
    { name: "tasks.list.open", feature: "tasks", side: "browser", label: "Abrir a lista de tarefas" },
    { name: "tasks.list.read", feature: "tasks", side: "server", label: "Ler as tarefas" },
    { name: "tasks.list.filter", feature: "tasks", side: "browser", label: "Filtrar a lista", event: "task_filter_apply" },
])
```

- `name`: minúsculas, 2 a 4 segmentos separados por ponto. `event` é emitido quando a operação termina com `ok`.
- Resultados: `ok`, `error` e `cancelled`. Erros: `validation`, `unauthorized`, `not_found`, `conflict`, `rate_limited`,
  `timeout`, `network`, `server` e `unknown`.
- `outcomes` limita os resultados da operação (padrão: todos). Uma operação do navegador que só termina em `ok` publica 8 séries
  em vez de 32. Um resultado de fora não é enviado nem contado, e o lote que o traga é recusado.
- Nunca coloque texto digitado, id, URL, versão ou commit em nome ou label.

## 2. Servidor

```ts
import { createTelemetryServer, processMetrics, startMetricsEndpoint } from "@nandobfer/integracoes/telemetria/server"

export const telemetry = createTelemetryServer({ catalog, key: "meu-app", release: { version: "1.4.0", buildId } })

telemetry.configure({ enabled: true, sampleRate: 1 })
startMetricsEndpoint({ port: 9464, allowedAddresses: ["192.168.176.10"], render: () => telemetry.render(processMetrics) })

export const GET = () => telemetry.measure("tasks.list.read", async () => Response.json(await listTasks()))

// POST /api/telemetry
const result = await telemetry.ingest(request, { session: sessionId })
return "reply" in result ? Response.json(result.reply) : new Response(null, { status: result.status })
```

- `key`: a instrumentação e as rotas do Next podem ficar em bundles diferentes; a mesma chave soma no mesmo estado.
- `measure` devolve o resultado ou relança o erro original. Uma falha da coleta não chega à operação.
- `session`: identifique a sessão **autorizada pelo app**; `null` recusa. Ela só limita a frequência e não é gravada.
- `previousSession`: sem `session`, um pedido é recusado (401) sem alterar contador, porque qualquer um pode enviá-lo. Informe
  aqui a sessão anterior que o app **comprovou** (ex.: cookie assinado e vencido) para a recusa entrar em `rejectedBy`, dentro
  do limite de lotes. Ela nunca autoriza a ingestão. Os cabeçalhos de origem não servem de prova.
- `releaseAge`: quantas versões a página está atrás do servidor (0 = a mesma), pelo histórico de deploys do app. Vira a label
  `release_age` (`0` a `5` ou `other`) de `app_operation_release_total`, que permite atribuir a contagem do Prometheus à versão
  da página sem usar build ou commit como label. Sem a função, só o build do próprio processo é reconhecido.
- `onMeasurement` recebe cada medição contada (operação, resultado, tipo de erro, duração, amostragem e release). É síncrono:
  guarde em memória e grave depois. Uma falha nele não chega à operação.
- `counter` e `histogram` criam métricas próprias no mesmo exportador. Use labels de valores fechados.
- `maxSeries` muda o limite de séries do processo (padrão 500, até 2.000). Some também as **amostras**: um histograma publica uma
  linha por faixa e mais três, e o Prometheus costuma recusar a coleta inteira acima de 5.000.
- As séries de cada operação nascem em zero (11 por operação, mais 21 nas do navegador; menos com `outcomes`, e dentro do limite por processo): sem isso, o `increase` do
  Prometheus perderia a primeira medição depois de um deploy.
- Desligada, `render` responde só `telemetry_collection_enabled 0`: a coleta segue de pé e não parece falha.

### Guardar histórico

`drain()` entrega os resumos por hora (contagem, total estimado, soma, faixas e release) e as perdas do transporte. Grave
onde quiser, somando às linhas existentes; se a gravação falhar, chame `restore(drain)`.

```ts
const pending = telemetry.drain()
try {
    await save(pending)
} catch {
    telemetry.restore(pending)
}
```

## 3. Navegador

Com React:

```tsx
const client = useTelemetryClient({ catalog, endpoint: "/api/telemetry", enabled, sampleRate, release })
return <TelemetryProvider client={client}>{children}</TelemetryProvider>
```

Sem React:

```js
import { createTelemetryClient } from "@nandobfer/integracoes/telemetria/browser"

const client = createTelemetryClient({ catalog, endpoint: "/api/telemetry", enabled: true, release: { version, buildId } })
client.attach()
const interaction = client.start("tasks.list.open")
load().then(() => interaction.ok(), (error) => interaction.error(error))
```

- Só o primeiro desfecho de uma interação conta. `error` aceita o erro capturado e guarda apenas a categoria.
- `configure` liga, desliga e muda a amostragem sem recarregar. A resposta do backend também atualiza a configuração.
- `onEvent` repassa os eventos de produto (ex.: ao Umami) já na mesma amostra da métrica.
- `scope` divide um sorteio entre sinais da mesma visita, até `releaseScope`.

## 4. Limites

| Onde | Limite |
|---|---|
| Navegador | 100 sinais na fila, lotes de 20 a cada 10 s, prazo de 5 s, 3 tentativas (5 s e 15 s de espera) e pausa de 5 min |
| Servidor | 16 KB por lote, 30 lotes por minuto por sessão, 500 séries por processo (até 2.000 com `maxSeries`) |

A coleta nunca mede a si mesma como sinal. Perdas, envios e tempo de envio seguem no campo `loss` do próximo lote:
`dropped` (fila cheia), `failed` (rede, prazo ou 5xx) e `refused` (o backend recusou, 4xx). No servidor, `drain()` traz em
`rejectedBy` os lotes recusados por motivo: `unauthorized`, `origin`, `rate`, `type`, `size` ou `schema`.

## 5. Outras linguagens

O contrato é HTTP e texto do Prometheus; não é preciso usar este pacote.

- **Servidor:** publique `/metrics` numa porta privada com o histograma `app_operation_duration_seconds` (labels `feature`,
  `operation`, `side`, `outcome` e `error_type`, que vale `none` sem erro; faixas `0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30`) e
  `telemetry_collection_enabled` (1 ou 0). Publique as séries em zero antes da primeira medição.
- **Cliente:** envie ao backend do app:

```json
{
    "v": 1,
    "id": "0f1c6a52-6a0d-4f0c-9d8e-0a4f3b1c2d3e",
    "release": { "version": "1.4.0", "buildId": "a1b2c3" },
    "loss": { "dropped": 0, "failed": 0, "refused": 0, "sends": 1, "sendMs": 42 },
    "signals": [{ "operation": "tasks.list.open", "outcome": "ok", "durationMs": 312, "sampleRate": 1 }]
}
```

Repita o mesmo `id` nas novas tentativas: o lote conta uma vez. A resposta traz `enabled`, `sampleRate` e `accepted`.

Os nomes seguem os conceitos do OpenTelemetry (duração em segundos, resultado e tipo de erro como atributos). Não é preciso
instalar o Collector.

## 6. Adaptador da central (opcional)

```ts
telemetriaIntegration({ prometheusUrl: "http://prometheus:9090", umamiUrl: "https://umami.exemplo.com" })
telemetriaServer()
```

- Interruptores separados para produção, prévia e desenvolvimento (só produção nasce ligada) e amostragem em porcentagem.
  `telemetrySettingsOf(values, environment)` devolve a configuração em vigor.
- `prometheusReader(url)`: alvos, indicador da coleta e contagem por operação num intervalo. As consultas são fixas e sempre
  filtram o projeto e o ambiente (labels `project` e `environment` do alvo). `operationsByReleaseAge` separa as operações do
  navegador pela idade da versão da página; consulte um intervalo com um só build no servidor, porque a idade é relativa a ele.
- `umamiReader(access)`: sites (do usuário e das equipes), páginas e eventos, no total ou por `tag` (`eventsByTag`; envie o
  build da página como `tag`, até 50 caracteres). A chave de API exige o Umami 3.4.0 ou mais
  recente e vale no lugar do usuário e da senha. Chave recusada é erro; o leitor não troca de credencial sozinho.
- `increase(scope, family, windows)` lê uma métrica própria declarada no código do app (`metric`, `by`, `match`), em até 400
  janelas iguais de até 15 dias. Janela sem amostra não aparece: ausência não é zero. O valor é estimado. `coverage` diz que
  fração de cada janela teve coleta, e `oldestSampleAt`, desde quando há dados (exige que o Prometheus colete a si mesmo).
- `metrics(scope)` lista as métricas acumuladas que o projeto expôs nas últimas 24 h: `counter`, `sum` e `histogram` (nome-base e
  faixas), cada uma com as labels e até 200 valores por label. Medidores ficam fora. `sampleRatio(scope, windows)` diz que fração
  das medições do SDK foi gravada, para estimar o total quando a amostragem está abaixo de 100%.
- `pageviewSeries` e `eventSeries` agrupam por hora (até 48 h) ou dia (até 180 dias) no fuso informado.
- Falhas chegam como `TelemetrySourceError`, com `kind` `unconfigured`, `denied` ou `transport`.
