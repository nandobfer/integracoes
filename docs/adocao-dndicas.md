# Adoção no dndicas

O dndicas tem 19 integrações com o mesmo núcleo copiado: coleções, cifra e precedência. Não há migração de dados.

1. **Dependência**: `pnpm add github:nandobfer/integracoes#vX.Y.Z` e `@source` do `dist` no CSS global.
2. **Registro**: as comuns (Pusher, SMTP, Storage S3, GitHub, Crons, API interna, IA) vêm da lib. `perfix`, `opex`, `translation` e as demais próprias viram adaptadores do app.
3. **Campos de card**: `group: "card"` e `pusherClientUrls` existem no contrato com o mesmo significado.
4. **Permissões**: hoje elas derivam dos ids. Declare `permissions` em cada definição ou derive no `authorize` a partir de `def.id`.
5. **OpenCode e chaveiro**: no dndicas, o provedor por API key guarda um único segredo `apiKey`. Na lib, os provedores de IA usam o chaveiro: a primeira chave cadastrada pela tela vira a principal. Enquanto não houver chave no chaveiro, o segredo antigo continua valendo pelo `env`. Cadastre a chave pela tela antes de remover a variável.
6. **Rotas e páginas**: catch-alls `nextHandlers("integrations")`, `nextHandlers("ai")` e `[[...slug]]`.
7. **Testes**: `createTestRuntime` de `/testing`.
