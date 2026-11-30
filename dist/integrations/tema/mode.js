/**
 * Modo de cada pessoa (Claro ou Escuro), extraído do Zaturno (#186): guardado neste navegador (localStorage e um
 * cookie de um ano) e lido no servidor, para a página já abrir no modo certo, sem piscar. O modo vira
 * `data-theme-mode`, `data-theme` e `color-scheme` no `<html>`; o `THEME_BRIDGE_CSS` escolhe as cores por
 * `light-dark()`. Módulo puro (o navegador só é tocado nas funções que dizem isso).
 */
export const THEME_MODES = ["light", "dark"];
/** Quem não escolheu (ou tem valor inválido guardado) abre no Escuro. */
export const DEFAULT_THEME_MODE = "dark";
/** Onde o modo fica guardado (localStorage e cookie). */
export const THEME_MODE_STORAGE_KEY = "tema-modo";
export const isThemeMode = (value) => typeof value === "string" && THEME_MODES.includes(value);
export const THEME_MODE_PREFERENCES = ["light", "dark", "system"];
export const isThemeModePreference = (value) => typeof value === "string" && THEME_MODE_PREFERENCES.includes(value);
/** Modo usado com "Padrão do sistema" quando a preferência do sistema não é conhecida (no servidor). */
export const SYSTEM_THEME_MODE_FALLBACK = "light";
/**
 * Modo inicial: o guardado neste navegador vence; senão o padrão do app. Com `"system"`, segue `prefersDark`
 * (`undefined` = desconhecido, como no servidor: Claro, corrigido pelo script do `<head>` antes de pintar).
 */
export function resolveInitialThemeMode(stored, preference, prefersDark) {
    if (isThemeMode(stored))
        return stored;
    if (preference !== "system")
        return preference;
    if (prefersDark === undefined)
        return SYSTEM_THEME_MODE_FALLBACK;
    return prefersDark ? "dark" : "light";
}
/** Navegador: o sistema operacional prefere o escuro? */
export const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";
/** Valor de um cookie numa string `document.cookie` (`null` se ausente). */
export function readCookieValue(cookies, name) {
    for (const part of cookies.split(";")) {
        const [key, ...rest] = part.trim().split("=");
        if (key === name)
            return rest.join("=");
    }
    return null;
}
/**
 * Navegador: modo escolhido pela pessoa, ou `null` se ela não escolheu. Lê o localStorage e, sem ele (apagado ou
 * bloqueado), o cookie, que o servidor também lê: as duas fontes valem igual.
 */
export function readStoredThemeMode(storageKey = THEME_MODE_STORAGE_KEY) {
    try {
        const value = window.localStorage.getItem(storageKey);
        if (isThemeMode(value))
            return value;
    }
    catch {
        // Sem armazenamento: vale o cookie.
    }
    try {
        const cookie = readCookieValue(document.cookie, storageKey);
        return isThemeMode(cookie) ? cookie : null;
    }
    catch {
        return null;
    }
}
/** Valor do cookie → modo válido; qualquer outra coisa vira o padrão. */
export function resolveThemeMode(value, fallback = DEFAULT_THEME_MODE) {
    return isThemeMode(value) ? value : fallback;
}
/** Atributos do `<html>` para o modo (o servidor renderiza; `applyThemeMode` faz o mesmo no navegador). */
export function themeModeAttributes(mode) {
    return { "data-theme-mode": mode, "data-theme": mode, style: { colorScheme: mode } };
}
/** Navegador: aplica o modo no `<html>`. */
export function applyThemeMode(mode, root = document.documentElement) {
    root.dataset.themeMode = mode;
    root.dataset.theme = mode;
    root.style.colorScheme = mode;
}
/** Navegador: guarda o modo (localStorage e cookie de um ano, para o servidor ler). */
export function storeThemeMode(mode, storageKey = THEME_MODE_STORAGE_KEY, path = "/") {
    try {
        window.localStorage.setItem(storageKey, mode);
    }
    catch {
        // Sem armazenamento: o modo vale só nesta página.
    }
    document.cookie = `${storageKey}=${mode}; path=${path}; max-age=31536000; samesite=lax`;
}
/**
 * Script para o `<head>`, antes de qualquer conteúdo: aplica o modo guardado neste navegador antes de pintar (a página
 * pode vir de cache, renderizada com outro cookie). Sem valor guardado, fica o que o servidor renderizou. Use com
 * `<script dangerouslySetInnerHTML={{ __html: themeModeScript() }} />`.
 */
export function themeModeScript(storageKey = THEME_MODE_STORAGE_KEY, defaultMode) {
    const key = JSON.stringify(storageKey);
    // Com o padrão do app: sem escolha guardada, aplica o padrão ("system" consulta o sistema operacional).
    const fallback = isThemeModePreference(defaultMode)
        ? defaultMode === "system"
            ? `m=window.matchMedia&&window.matchMedia(${JSON.stringify(SYSTEM_DARK_QUERY)}).matches?"dark":"light";`
            : `m=${JSON.stringify(defaultMode)};`
        : "return;";
    // A escolha da pessoa vem do localStorage ou, sem ele, do cookie (o mesmo que o servidor lê).
    const cookie = `var c=("; "+document.cookie).split("; "+${key}+"=");if(c.length>1)m=c.pop().split(";")[0];`;
    return `(function(){try{var m=null;try{m=localStorage.getItem(${key});}catch(e){}if(m!=="light"&&m!=="dark"){try{${cookie}}catch(e){}}if(m!=="light"&&m!=="dark"){${fallback}}var r=document.documentElement;r.dataset.themeMode=m;r.dataset.theme=m;r.style.colorScheme=m;}catch(e){}})();`;
}
