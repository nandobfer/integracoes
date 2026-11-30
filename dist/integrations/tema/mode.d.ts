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
export declare function themeModeScript(storageKey?: string): string;
