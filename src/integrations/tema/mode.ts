/**
 * Modo de cada pessoa (Claro ou Escuro), extraído do Zaturno (#186): guardado neste navegador (localStorage e um
 * cookie de um ano) e lido no servidor, para a página já abrir no modo certo, sem piscar. O modo vira
 * `data-theme-mode`, `data-theme` e `color-scheme` no `<html>`; o `THEME_BRIDGE_CSS` escolhe as cores por
 * `light-dark()`. Módulo puro (o navegador só é tocado nas funções que dizem isso).
 */

export type ThemeMode = "light" | "dark"

export const THEME_MODES: readonly ThemeMode[] = ["light", "dark"]

/** Quem não escolheu (ou tem valor inválido guardado) abre no Escuro. */
export const DEFAULT_THEME_MODE: ThemeMode = "dark"

/** Onde o modo fica guardado (localStorage e cookie). */
export const THEME_MODE_STORAGE_KEY = "tema-modo"

export const isThemeMode = (value: unknown): value is ThemeMode => typeof value === "string" && (THEME_MODES as readonly string[]).includes(value)

/** Valor do cookie → modo válido; qualquer outra coisa vira o padrão. */
export function resolveThemeMode(value: string | null | undefined, fallback: ThemeMode = DEFAULT_THEME_MODE): ThemeMode {
    return isThemeMode(value) ? value : fallback
}

/** Atributos do `<html>` para o modo (o servidor renderiza; `applyThemeMode` faz o mesmo no navegador). */
export function themeModeAttributes(mode: ThemeMode) {
    return { "data-theme-mode": mode, "data-theme": mode, style: { colorScheme: mode } } as const
}

/** Navegador: aplica o modo no `<html>`. */
export function applyThemeMode(mode: ThemeMode, root: HTMLElement = document.documentElement) {
    root.dataset.themeMode = mode
    root.dataset.theme = mode
    root.style.colorScheme = mode
}

/** Navegador: guarda o modo (localStorage e cookie de um ano, para o servidor ler). */
export function storeThemeMode(mode: ThemeMode, storageKey = THEME_MODE_STORAGE_KEY, path = "/") {
    try {
        window.localStorage.setItem(storageKey, mode)
    } catch {
        // Sem armazenamento: o modo vale só nesta página.
    }
    document.cookie = `${storageKey}=${mode}; path=${path}; max-age=31536000; samesite=lax`
}

/**
 * Script para o `<head>`, antes de qualquer conteúdo: aplica o modo guardado neste navegador antes de pintar (a página
 * pode vir de cache, renderizada com outro cookie). Sem valor guardado, fica o que o servidor renderizou. Use com
 * `<script dangerouslySetInnerHTML={{ __html: themeModeScript() }} />`.
 */
export function themeModeScript(storageKey = THEME_MODE_STORAGE_KEY) {
    const key = JSON.stringify(storageKey)
    return `(function(){try{var m=localStorage.getItem(${key});if(m!=="light"&&m!=="dark")return;var r=document.documentElement;r.dataset.themeMode=m;r.dataset.theme=m;r.style.colorScheme=m;}catch(e){}})();`
}
