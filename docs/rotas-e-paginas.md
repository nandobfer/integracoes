# Rotas e páginas

## Rotas: catch-all por ponto de montagem

As rotas da central são **dados**: rotas genéricas mais as `routes` dos adaptadores. O app cria um
arquivo catch-all para cada ponto de montagem usado:

```ts
// src/app/api/integrations/[[...path]]/route.ts
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const { GET, POST, PUT, PATCH, DELETE } = integrations.nextHandlers("integrations")
```

**Catch-all opcional na raiz.** O ponto de montagem `integrations` tem rota de caminho vazio (`GET /api/integrations`,
a lista da central), então a pasta é `[[...path]]`. No Next, o catch-all obrigatório (`[...path]`) exige ao menos um
segmento: com ele, `/api/integrations` cai fora da rota (a lista quebra e a tela mostra "Não foi possível carregar as
integrações."). Regra para qualquer ponto de montagem: se algum adaptador declara rota com `path: ""`, use
`[[...path]]`; sem rota na raiz, use `[...path]`, que não sombreia rotas estáticas do app no mesmo prefixo.

Rotas genéricas (`/api/integrations`):

| Método | Caminho | Ação |
|---|---|---|
| GET | `/` | lista |
| GET / PATCH | `/:id` | detalhe e gravação |
| POST | `/:id/test` | teste (NDJSON) |
| GET | `/:id/logs` | logs de debug |
| GET | `/:id/openapi` | especificação do explorador |
| POST | `/:id/explore` | executa uma operação |
| POST | `/:id/jobs/:jobId/run` | roda uma rotina agora |

Pontos de montagem do `/ia`, cada um com o próprio catch-all:

| Ponto de montagem | Caminho | Conteúdo |
|---|---|---|
| `ai` | `/api/ai/[...path]` | `providers/:provider/{models,keys,usage}`, `agents`, `skills`, `model-favorites` e `custom-providers` |
| `opencode` | `/api/opencode/[...path]` | `quota/go` |
| `command-code` | `/api/command-code/[...path]` | `usage` |

No Next, uma rota estática do app tem precedência sobre o catch-all. Por isso, não deixe rotas antigas no mesmo caminho de uma rota da central, porque elas sombreiam o despacho.

## Páginas: catch-all opcional

```tsx
// src/app/(app)/integracoes/[[...slug]]/page.tsx
import { notFound, redirect } from "next/navigation"
import { integrationsRegistry } from "@/features/integrations/registry/definitions"
import { IntegrationsCentralPage } from "@/features/integrations/registry/client"

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
    const { slug = [] } = await params
    const match = integrationsRegistry.match(slug)
    if (match?.kind === "redirect") redirect(match.to)
    return <IntegrationsCentralPage slug={slug} />
}
```

`registry.match(slug)` devolve um destes resultados:

- a lista;
- uma integração, pelo caminho próprio ou pelo `id`, com o resto do caminho;
- um redirecionamento, quando o caminho é legado ou é o `id` de uma integração que tem caminho próprio;
- um redirecionamento para a aba da mãe (`<caminho da mãe>?aba=<hostTab>`), quando o caminho é de uma integração
  hospedada (`parent` + `hostTab`), inclusive subcaminhos e `legacyPaths`. Como o destino já traz `?aba=`, ao repassar a
  query recebida, mescle-a com a do destino (a `aba` do destino vale);
- `null`, quando nada casa.

Integrações criadas em tempo de execução, como `ia/custom-<slug>`, são resolvidas no navegador pela lista da API.
