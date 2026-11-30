/**
 * Modo de cada pessoa (Claro ou Escuro), extraído do Zaturno (#186): guardado neste navegador (localStorage e um
 * cookie de um ano) e lido no servidor, para a página já abrir no modo certo, sem piscar. O modo vira
 * `data-theme-mode`, `data-theme` e `color-scheme` no `<html>`; o `THEME_BRIDGE_CSS` escolhe as cores por
 * `light-dark()`. Módulo puro (o navegador só é tocado nas funções que dizem isso).
 */
export type ThemeMode = "light" | "dark";
export declare const THEME_MODES: readonly ThemeMode[];
/** Quem não escolheu (ou tem valor inválido guardado) abre no Escuro. */
export declare const DEFAULT_THEME_MODE: ThemeMode;
/** Onde o modo fica guardado (localStorage e cookie). */
export declare const THEME_MODE_STORAGE_KEY = "tema-modo";
export declare const isThemeMode: (value: unknown) => value is ThemeMode;
/**
 * Modo padrão do app (integração Tema): Claro, Escuro ou o do sistema operacional de cada pessoa. Vale só para quem
 * ainda não escolheu neste navegador; a escolha da pessoa (`tema-modo`) sempre prevalece.
 */
export type ThemeModePreference = ThemeMode | "system";
export declare const THEME_MODE_PREFERENCES: readonly ThemeModePreference[];
export declare const isThemeModePreference: (value: unknown) => value is ThemeModePreference;
/** Modo usado com "Padrão do sistema" quando a preferência do sistema não é conhecida (no servidor). */
export declare const SYSTEM_THEME_MODE_FALLBACK: ThemeMode;
/**
 * Modo inicial: o guardado neste navegador vence; senão o padrão do app. Com `"system"`, segue `prefersDark`
 * (`undefined` = desconhecido, como no servidor: Claro, corrigido pelo script do `<head>` antes de pintar).
 */
export declare function resolveInitialThemeMode(stored: string | null | undefined, preference: ThemeModePreference, prefersDark?: boolean): ThemeMode;
/** Navegador: o sistema operacional prefere o escuro? */
export declare const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";
/** Valor de um cookie numa string `document.cookie` (`null` se ausente). */
export declare function readCookieValue(cookies: string, name: string): string | null;
/**
 * Navegador: modo escolhido pela pessoa, ou `null` se ela não escolheu. Lê o localStorage e, sem ele (apagado ou
 * bloqueado), o cookie, que o servidor também lê: as duas fontes valem igual.
 */
export declare function readStoredThemeMode(storageKey?: string): ThemeMode | null;
/** Valor do cookie → modo válido; qualquer outra coisa vira o padrão. */
export declare function resolveThemeMode(value: string | null | undefined, fallback?: ThemeMode): ThemeMode;
/** Atributos do `<html>` para o modo (o servidor renderiza; `applyThemeMode` faz o mesmo no navegador). */
export declare function themeModeAttributes(mode: ThemeMode): {
    readonly "data-theme-mode": ThemeMode;
    readonly "data-theme": ThemeMode;
    readonly style: {
        readonly colorScheme: ThemeMode;
    };
};
/** Navegador: aplica o modo no `<html>`. */
export declare function applyThemeMode(mode: ThemeMode, root?: HTMLElement): void;
/** Navegador: guarda o modo (localStorage e cookie de um ano, para o servidor ler). */
export declare function storeThemeMode(mode: ThemeMode, storageKey?: string, path?: string): void;
/**
 * Script para o `<head>`, antes de qualquer conteúdo: aplica o modo guardado neste navegador antes de pintar (a página
 * pode vir de cache, renderizada com outro cookie). Sem valor guardado, fica o que o servidor renderizou. Use com
 * `<script dangerouslySetInnerHTML={{ __html: themeModeScript() }} />`.
 */
export declare function themeModeScript(storageKey?: string, defaultMode?: ThemeModePreference): string;
