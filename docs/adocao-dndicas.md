# Adoção no dndicas

O dndicas tem 19 integrações com o mesmo núcleo copiado: coleções, cifra e precedência. Não há migração de dados.

1. **Dependência**: `pnpm add github:nandobfer/integracoes#vX.Y.Z` e `@source` do `dist` no CSS global.
2. **Registro**: as comuns (Pusher, SMTP, Storage S3, GitHub, Crons, API interna, IA) vêm da lib. `perfix`, `opex`, `translation` e as demais próprias viram adaptadores do app.
3. **Campos de card**: `group: "card"` e `pusherClientUrls` existem no contrato com o mesmo significado.
4. **Permissões**: hoje elas derivam dos ids. Declare `permissions` em cada definição ou derive no `authorize` a partir de `def.id`.
5. **OpenCode e chaveiro**: no dndicas, o provedor por API key guarda um único segredo `apiKey`. Na lib, os provedores de IA usam o chaveiro: a primeira chave cadastrada pela tela vira a principal. Enquanto não houver chave no chaveiro, o segredo antigo continua valendo pelo `env`. Cadastre a chave pela tela antes de remover a variável.
6. **Rotas e páginas**: catch-alls `nextHandlers("integrations")`, `nextHandlers("ai")` e `[[...slug]]`.
7. **Testes**: `createTestRuntime` de `/testing`.

## Ambiente e modo debug

A central não tem mais a escolha Interno/Externo nem o switch de modo debug: o debug é sempre ativo e todo
evento das integrações é registrado (console, `integration_logs` com TTL de 48 h e o canal da integração). Ao
migrar, apague o switch e o campo de ambiente das telas próprias; os campos `environment` e `debugMode` dos
documentos antigos continuam no banco e não são lidos.
