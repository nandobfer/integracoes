# Tema derivado e modo Claro/Escuro (`/tema`)

Extraído do Zaturno (ZC-3, #186). Uma cor só, a primária salva na integração **Tema**, gera todas as cores da interface
nos dois modos. O módulo é puro (servidor e navegador); o app só aplica o resultado no layout raiz.

## Paleta

```ts
import { deriveTheme, themeCss, THEME_BRIDGE_CSS } from "@nandobfer/integracoes/tema"

const theme = deriveTheme(primariaSalva /* ou null */, { defaultPrimary: "#8000FF" })
// <style>{THEME_BRIDGE_CSS + themeCss(theme)}</style> no <head>
```

- **Marca**: no Escuro, a própria primária (clareia só o necessário para 4,5:1 com o texto escuro sobre ela; `adjusted`
  avisa); no Claro, a mesma matiz escurecida até 4,5:1 com o texto branco.
- **Neutros** (texto, ícones, bordas, fundos, superfícies): croma baixo na matiz da primária. `hueShift` desloca a
  matiz perto de uma referência (o Zaturno usa `{ reference: 155, neutral: 80, panel: 38 }`). Primária cinza → neutros
  cinza.
- **Painel** (`--tema-panel`, `--tema-panel-glow`) e **gráficos** (`--chart-1..6`).

`themeCss` escreve as `--tema-<token>-{light,dark}` em `:root:root` (só nomes e hex calculados). `THEME_BRIDGE_CSS`
define os tokens do shadcn como cores completas com `light-dark()`: `--background`, `--foreground`, `--card`,
`--popover`, `--primary` (+ `--primary-hover`, `--primary-text`, `--primary-subtle`), `--secondary`, `--muted`,
`--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--sidebar*`, `--panel`, `--panel-glow`.

No Tailwind 4 do app, os tokens entram sem `hsl(...)` e a variante `dark` segue o atributo:

```css
@variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
@theme inline {
  --color-background: var(--background);
  --color-primary: var(--primary);
  /* ... */
}
```

Transparências: `bg-primary/15` ou `color-mix(in oklab, var(--primary) 18%, transparent)`, nunca `hsl(var(--x)/a)`.

## Modo da pessoa

- Servidor: `resolveThemeMode(cookies().get(THEME_MODE_STORAGE_KEY)?.value)` e `<html {...themeModeAttributes(mode)}>`.
- `<head>`: `<script dangerouslySetInnerHTML={{ __html: themeModeScript() }} />` (página vinda de cache).
- Navegador: `useThemeMode()` (`mode`, `setMode`, `toggle`) ou `<ThemeModeToggle />` de `/tema/react`. A troca vale na
  hora e fica no localStorage e num cookie de um ano. Sem escolha, o Escuro (ou o modo padrão do app, abaixo).

## Modo padrão do app (opcional)

Claro, Escuro ou **Padrão do sistema**, escolhido no card "Modo padrão" do Tema. Vale só para quem ainda não escolheu
no próprio navegador: a escolha da pessoa (`tema-modo`, no localStorage ou, sem ele, no cookie) sempre prevalece.

- Liga com `store.writeDefaultMode(modo, expectedVersion, actorId)` no `temaServer` (e `defaultMode`, o de fábrica).
  Sem ele, a rota e o card não existem e `GET tema/settings` não traz `modoPadrao`/`modoVersion`.
- `PATCH tema/mode` com `{ modoPadrao: "light" | "dark" | "system", version }` (`themeDefaultModeSchema`): versão
  otimista própria (`modoVersion`, 409 `VERSION_CONFLICT`), sem mexer na versão da cor; auditado (`antes`/`depois:
  { modoPadrao }`) e avisado por `onThemeChanged`.
- Layout: o servidor usa `resolveInitialThemeMode(cookie, modoPadrao)` (com `"system"` e sem escolha, renderiza o
  Claro); o `<head>` leva `themeModeScript(THEME_MODE_STORAGE_KEY, modoPadrao)`, que aplica o padrão (ou o do sistema)
  antes de pintar; no `<body>`, `<ThemeModeDefaultSync defaultMode={modoPadrao} />` reaplica quando o padrão muda e,
  com `"system"`, acompanha a troca do sistema operacional até a pessoa escolher no `ThemeModeToggle`.

## Editor

`temaClient({ defaultPrimary, assets, hueShift? })`: sem `preview`, mostra `ThemePreview` (os dois modos com a paleta
derivada e o contraste); sem `isAdjusted`, usa `deriveTheme(...).adjusted`.
