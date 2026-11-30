# Criar um adaptador

Toda integração, seja da biblioteca ou do app, segue o mesmo contrato. Ele tem três partes ligadas pelo `id`, ou pelo `kind` quando as integrações são criadas em tempo de execução. A separação existe para que o código de servidor nunca entre no bundle do navegador.

## 1. Definição pura (`defineIntegration`)

```ts
import { defineIntegration } from "@nandobfer/integracoes"

export const exemploIntegration = defineIntegration({
    id: "exemplo",
    name: "Exemplo",
    description: "Serviço de exemplo",          // uma linha; a tabela trunca o excedente
    streamsDebugOverPusher: true,
    publicFields: [
        { key: "baseUrl", label: "URL base", kind: "url", required: true, urlOriginOnly: true },
        { key: "mode", label: "Modo", kind: "segmented", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }], defaultValue: "a" },
        { key: "extra", label: "Extra", kind: "text", required: true, visibleWhen: { field: "mode", equals: "b" } },
    ],
    secretFields: [{ key: "token", label: "Token", required: true }],
})
```

Campos opcionais:

| Campo | Para que serve |
|---|---|
| `path` e `legacyPaths` | Definem o caminho próprio e os caminhos antigos, que redirecionam para ele. |
| `icon` | Ícone serializável: o nome de um ícone registrado no `IntegrationsProvider` (`icons`) ou a URL de uma imagem (`https://…`, `/…`, `data:`). Aparece na lista e no cabeçalho da página. |
| `order` | Posição na lista (menores primeiro). Sem `order`, a integração vem depois das ordenadas, na ordem do registro. |
| `parent` | Torna a integração filha: ela fica dentro da página da mãe. |
| `status: "in-development"` | Mostra só a linha informativa na lista. |
| `explorer`, `managedSwaggerPath` e `defaultSwagger` | Configuram a documentação OpenAPI. |
| `permissions` | Recebe chaves opacas que o `authorize` do app interpreta. |
| `cronJobs` | Declara as rotinas internas com as capacidades `scope`, `retentionDays` e `integration`. |

**Origem.** A lista de integrações mostra de onde vem cada adaptador: **"Biblioteca"** para as definições
publicadas aqui (todas saem com `source: "library"`) e **"Próprio"** para as do app, criadas com
`defineIntegration` (sem `source`, vale `app`). Estender uma definição da biblioteca (`extendDefinition`)
mantém "Biblioteca".

**Debug sempre ativo.** Não existe ambiente nem modo debug: todo evento de `integrationDebug(id)` vai para o
console do servidor, para `integration_logs` (TTL de 48 h) e, com `streamsDebugOverPusher`, para o canal
`private-integration-{id}`. Segredos e chaves sensíveis são mascarados antes de qualquer destino.

Campos de segredo:

| Tipo de segredo | Comportamento |
|---|---|
| `keyRing` | O segredo vem do chaveiro de chaves nomeadas. |
| `group: "card"` ou `managed` | A gravação acontece só pela rota de um card ou pela configuração automática. |
| `requiredWhen` | O segredo é obrigatório sob uma condição. |
| `multiline` | O valor tem várias linhas. |

## 2. Servidor (`defineIntegrationServer`)

```ts
import { defineIntegrationServer, fail, okResponse, route, type IntegrationTester } from "@nandobfer/integracoes/server"

const testExemplo: IntegrationTester = async ({ emit, signal }) => {
    const { baseUrl } = await getIntegrationConfig<{ baseUrl?: string }>("exemplo")
    if (!baseUrl) fail("Informe a URL base")
    emit("step", `GET ${baseUrl}/health`)
    return "Serviço respondendo"
}

export const exemploServer = defineIntegrationServer({
    id: "exemplo",
    tester: testExemplo,
    routes: [route("GET", "exemplo/status", async () => okResponse({ ok: true }))],   // /api/integrations/exemplo/status
    jobs: { "exemplo-sync": async (job) => "sincronizado" },
})
```

O adaptador de servidor aceita estes campos:

| Campo | Para que serve |
|---|---|
| `tester` | Faz o teste de conexão. Pode devolver texto ou `warnResult(...)`, que deixa o status amarelo. |
| `routes` | Declara as rotas próprias. `mount` indica o ponto de montagem e o padrão é `integrations`. |
| `jobs` | Liga as rotinas declaradas em `cronJobs` aos seus executores. |
| `onEnable` | É chamado quando o campo `active` é ligado. |
| `resolveValues` | Ajusta os valores resolvidos. |
| `explorer` | Monta os cabeçalhos do explorador. |
| `dynamicChildren` | Cria integrações filhas em tempo de execução. |

## 3. Cliente (`defineIntegrationClient`)

Sem adaptador de cliente, a integração usa o **editor padrão**, com os cards Geral, Documentação, Campos públicos e Campos privados.

O adaptador de cliente aceita estes campos:

| Campo | Para que serve |
|---|---|
| `editor` | Substitui o formulário inteiro (por exemplo, com abas). |
| `cards` | Acrescenta cards abaixo dos campos. |
| `pages` | Declara páginas próprias por subcaminho, como `clientes/:clientId`. |

Um card com rascunho próprio (ex.: uma lista editada inteira) chama `useSectionDraft({ dirty, pending, save, undo })`:
o rodapé "Desfazer"/"Salvar" do `EditorForm` padrão passa a gravar e desfazer também o card. Um `editor` próprio
hospeda com `useSectionDraftHost` + `SectionDraftContext`.

## Estender um adaptador da biblioteca

Para mudar um adaptador da biblioteca sem copiá-lo, use as funções `extend*`:

- `extendDefinition` acrescenta campos e rotinas.
- `extendIntegrationServer` acrescenta rotas, rotinas e ganchos.
- `extendIntegrationClient` acrescenta páginas ou troca o editor.

## Registrar

O app lista as integrações em três arquivos:

1. `createIntegrationRegistry({ integrations })` reúne as definições puras.
2. `createIntegrationsServer({ adapters })` recebe as partes de servidor.
3. `<IntegrationsProvider clients>` recebe as partes de cliente.

O exemplo mínimo completo está em `examples/next-minimal`.
