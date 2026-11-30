# Adoção no Zaturno CRM

O Zaturno tem uma cópia do mesmo núcleo: as mesmas coleções, a mesma cifra e a mesma precedência. A troca não migra dados.

1. **Dependência**: `pnpm add github:nandobfer/integracoes#vX.Y.Z` e `@source` do `dist` no CSS global. O `apk add git` do Dockerfile deixa de ser necessário com lockfile.
2. **Registro**: troque o catálogo próprio por `createIntegrationRegistry` com `basePath: "/administracao/integracoes"`. Pusher, SMTP, Storage S3, GitHub, Crons, API interna e IA vêm da lib. `meta`, `evolution` e as demais específicas do Zaturno viram adaptadores do app (`defineIntegration` + `defineIntegrationServer` + `defineIntegrationClient`).
3. **Permissões**: mova `viewKey`, `editKey` e `exploreKey` para `permissions` (`{ view, edit, explore }`). No `authorize(request, action, def)`, confira a chave `def.permissions[action]` com o perfix. A central é global: não existe tenant no núcleo.
4. **Segredos `managed` e `requiredWhen`**: já existem no contrato e mantêm o significado.
5. **Abas por caminho**: o Zaturno usa `/[id]/[aba]/[secao]`. Declare as abas no `editor` do adaptador de cliente e mantenha o catch-all `[[...slug]]`. O resto do caminho chega como `rest` em `pages` (`path: ":aba/:secao"`).
6. **Rotas**: substitua as pastas de `src/app/api/integrations/**` pelo catch-all `nextHandlers("integrations")`. As rotas específicas viram `routes` dos adaptadores.
7. **Planos, Landing Page e Guias (0.9.0)**: vêm de `/planos`, `/landing` e `/guias`, com os stores sobre
   `platform_plans`, `landing_versions` e `guides`/`guide_versions`/`guide_views`, o catálogo de telas e elementos, os
   guias de fábrica e a sessão do assistente (`onOpened`) injetados. As rotas `planos/products*` e `guides/empresas`
   continuam do app, acrescentadas ao adaptador.
8. **Esqueci minha senha (0.10.0)**: `authServer({ passwordReset })` com a conta sobre `users` (`senhaHash` com o bcrypt
   do app e `sessionVersion` incrementado para encerrar as sessões), `resetUrl` a partir de `NEXT_PUBLIC_APP_URL` e as
   telas `/forgot-password` e `/reset-password` com as peças do DS Zaturno. As ações `SOLICITAR_REDEFINICAO_SENHA` e
   `REDEFINIR_SENHA` entram no enum da auditoria.
9. **Testes**: use `createTestRuntime` de `/testing` no lugar dos mocks da store.

## Ambiente e modo debug

A central não tem mais a escolha Interno/Externo nem o switch de modo debug: o debug é sempre ativo e todo
evento das integrações é registrado (console, `integration_logs` com TTL de 48 h e o canal da integração). Ao
migrar, apague o switch e o campo de ambiente das telas próprias; os campos `environment` e `debugMode` dos
documentos antigos continuam no banco e não são lidos.
