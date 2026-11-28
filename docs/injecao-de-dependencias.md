# Injeção de dependências

A biblioteca não importa nada do app. O app entrega os serviços centrais **uma vez por processo**:

- no servidor, em `createIntegrationsServer`;
- no navegador, em `<IntegrationsProvider>`.

## Servidor (`createIntegrationsServer`)

| Dependência | O que é |
|---|---|
| `registry` | Registro do app (`createIntegrationRegistry`). |
| `adapters` | Partes de servidor (da lib e do app). |
| `connect()` | Conecta ao banco antes da persistência padrão (ex.: `dbConnect`). |
| `persistence` | Persistência da central (`IntegrationsPersistence`): `configs`, `keyRing`, `statuses`, `logs`, `cronStates` e `apiTokens`. Sem ela, vale `mongoosePersistence()` (de `/mongoose`), nas coleções de sempre. Em testes, `memoryPersistence()` (de `/testing`); `extendPersistence({ configs: { list } })` troca só algumas operações e delega o resto. |
| `secretBox` | `createSecretBox()`. Por padrão lê `INTEGRATIONS_ENCRYPTION_KEY`, no mesmo formato e com a mesma derivação de chave do núcleo anterior. |
| `audit(entry)` | Auditoria do app (`{ userId, entidade, entidadeId, acao, antes, depois }`). Nunca recebe segredos. |
| `logger` | Compatível com Pino (`info`/`warn`/`error`/`debug`). |
| `realtime` | `trigger(canal, evento, dados)` dos canais `private-integration-{id}`; `publishAppEvent` para os eventos de tela; `isConfigured`. |
| `authorize(request, action, def)` | Devolve o ator `{ id }` ou uma `Response` 401/403. No Opex, a sessão do dono. No Zaturno, as chaves do perfix (`def.permissions`). |
| `basePath`, `port` | Montam a URL interna do app (documentação da API interna e rotinas HTTP). |
| `isSchedulerDisabled()` | Desliga o agendador automático (ex.: prévia que divide o banco). |
| `schedulerTickHooks` | Ganchos do app a cada tick de minuto. |
| `afterResponse(task)` | Executa trabalho depois da resposta (ex.: `after()` do Next). |
| `systemActorId` | Ator das gravações automáticas. |
| `env` | Variáveis de ambiente (o padrão é `process.env`). |

O retorno traz `getIntegration` e `getIntegrationConfig` tipados pelo `ConfigMap` do app (`createIntegrationsServer<MeuMapa>(...)`) e `nextHandlers(mount)` para os catch-alls.

## Navegador (`IntegrationsProvider`)

| Prop | O que é |
|---|---|
| `registry`, `clients` | Registro e partes de cliente. |
| `api` | Cliente HTTP compatível com axios, com `baseURL` na API (`/api`). |
| `apiBasePath` | Prefixo absoluto para os `fetch` diretos (streams NDJSON). |
| `realtime` | `acquire(canal)`/`release(canal)`, estado da conexão. |
| `appChannel` | Canal geral do app (padrão: `private-app`). |
| `slots`, `ui` | Avisos e peças que o app troca (ex.: o `Textarea` com modo Vim). |
| `icons` | Componentes de ícone pelo nome usado em `IntegrationDefinition.icon` (ex.: `{ github: Github }` do lucide-react). |

## `/ia`

A configuração pura vale no servidor e no navegador. Chame `configureIa` no módulo do registro com:

- `appName`: o nome do app nos textos;
- `originLabels`: os rótulos das origens de consumo;
- `keyRingNotes`: o aviso extra no card Chaves de API;
- `userAgent` (`{ name, url? }`): a identidade do app no `User-Agent` das chamadas ao OpenCode Go e ao Command Code, que
  exigem um `User-Agent` próprio de cada cliente (ex.: `Opex (opencode-go; +https://github.com/nandobfer/opex)`). Sem
  ela vale a identidade neutra da biblioteca (`integracoes (opencode-go; +https://github.com/nandobfer/integracoes)`).

No servidor, `configureIaServer({ onPrimaryKeyChanged, models })` liga o gancho de troca da chave principal (o Opex sincroniza o Engramind) e, com `models`, troca os modelos dos dados de IA (consumo, favoritos, preços, PTAX, uso diário das assinaturas, uso do JEV e provedores customizados). O padrão são os modelos Mongoose da biblioteca; os agregadores de consumo usam pipelines do MongoDB, então um modelo trocado precisa aceitar a mesma API do Mongoose.
