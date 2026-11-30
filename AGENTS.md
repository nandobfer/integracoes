# AGENTS.md

Guia para IAs que trabalham nesta biblioteca (`@nandobfer/integracoes`).

- Pacote único na raiz com subpaths (`exports`). **Não** transforme em monorepo: os consumidores instalam por `github:nandobfer/integracoes#vX.Y.Z` e o pnpm só instala o pacote da raiz.
- O `dist/` é **versionado**: toda mudança em `src/` sai com `pnpm build` e o `dist/` no mesmo commit. O CI falha se ele estiver desatualizado.
- Tags `vX.Y.Z` são imutáveis: correção sai em versão nova (`package.json` + `CHANGELOG.md`). A cada release, atualize também os exemplos de instalação do README para a tag nova.
- Nada de código de app: tudo que é do consumidor entra por injeção (`createIntegrationsServer`, `IntegrationsProvider`, `configureIa`). Textos em pt-BR; o nome do app vem de `configureIa({ appName })`.
- Termos: "integração", "adaptador" e "extensão". Não use "plugin" em nomes exportados, documentação ou textos de UI.
- Compatibilidade de dados é contrato: mesmas coleções, campos, ids, cifra, canais e eventos. Mudanças no banco só aditivas.
- UI: só tokens do tema (Tailwind 4), animações com Framer Motion, ícones lucide-react, toasts sonner.
- Validação: `pnpm lint && pnpm typecheck && pnpm test`. Testes de UI declaram `@vitest-environment happy-dom`. Leiaute real (largura, transbordamento) vai em `__tests__/**/*.browser.test.tsx`, projeto `browser` do Vitest (Chromium pelo Playwright, CSS do Tailwind gerado das fontes); antes, `pnpm exec playwright install --with-deps chromium`. Só os testes de unidade: `pnpm vitest run --project unit`.
