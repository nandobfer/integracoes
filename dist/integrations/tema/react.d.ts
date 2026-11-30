import { type ComponentType } from "react";
import { type IntegrationClientAdapter } from "../../react/adapter";
import { type OptionTabsOption } from "../../react/ui/option-tabs";
import { type ThemeHueShift } from "./derive";
import { type ThemeMode, type ThemeModePreference } from "./mode";
import { type ThemeAssetDto, type ThemeAssetInfo, type ThemeSettingsDto } from "./index";
/** Opções do app no editor do Tema: a cor de fábrica, a prévia e o ajuste de contraste dele e os arquivos de marca. */
export interface TemaClientOptions {
    defaultPrimary: string;
    assets: readonly ThemeAssetInfo[];
    /** Texto de ajuda do campo da cor. */
    primaryHelper?: string;
    /** Descrição do card da cor. */
    colorDescription?: string;
    /** Desvio de matiz dos neutros (o mesmo passado a `deriveTheme` no layout). */
    hueShift?: ThemeHueShift;
    /** Prévia da cor ainda não salva. Padrão: `ThemePreview` (os dois modos com o tema derivado). */
    preview?: ComponentType<{
        primaria: string;
    }>;
    /** A cor é ajustada para leitura (contraste)? Mostra o aviso. Padrão: `deriveTheme(...).adjusted`. */
    isAdjusted?(primaria: string): boolean;
    /** Depois de salvar (ex.: recarregar o layout para já mostrar o tema novo). */
    onSaved?(): void;
    /** Classe do fundo da amostra de um arquivo (padrão: escuro; versões para fundo claro sobre branco). */
    assetSurfaceClass?(asset: ThemeAssetInfo): string;
}
export declare const themeKeys: {
    all: readonly ["platform-theme"];
    settings: () => readonly ["platform-theme", "settings"];
};
export declare function useThemeSettings(): import("@tanstack/react-query").UseQueryResult<ThemeSettingsDto, Error>;
/**
 * Cor primária: seletor + hexadecimal, a prévia com a cor ainda não salva, "Voltar ao padrão", "Desfazer" e "Salvar"
 * (com confirmação: vale para todos na hora). A cor de fábrica é salva como `null`. Sem `<form>`: o card fica dentro
 * do formulário da integração.
 */
export declare function ThemeColorForm({ settings, readOnly, options }: {
    settings: ThemeSettingsDto;
    readOnly: boolean;
    options: TemaClientOptions;
}): import("react").JSX.Element;
export declare const THEME_DEFAULT_MODE_OPTIONS: readonly OptionTabsOption<ThemeModePreference>[];
/** Modo padrão do app: Claro, Escuro ou o do sistema, com "Desfazer" e "Salvar" (confirmado; vale na hora). */
export declare function ThemeDefaultModeForm({ settings, readOnly, options }: {
    settings: ThemeSettingsDto & {
        modoPadrao: ThemeModePreference;
    };
    readOnly: boolean;
    options: TemaClientOptions;
}): import("react").JSX.Element;
/** Um arquivo de marca: a imagem atual (enviada ou de fábrica), arrastar/escolher para trocar e "Restaurar padrão". */
export declare function ThemeAssetField({ asset, value, options, readOnly }: {
    asset: ThemeAssetInfo;
    value: ThemeAssetDto;
    options: TemaClientOptions;
    readOnly: boolean;
}): import("react").JSX.Element;
/** Cor primária e arquivos de marca, cada um com os próprios botões (vale para todos na hora). */
export declare function ThemeSettingsCard({ readOnly, options }: {
    readOnly?: boolean;
    options: TemaClientOptions;
}): import("react").JSX.Element;
/** Adaptador de cliente: os cards do Tema no editor padrão. */
export declare function temaClient(options: TemaClientOptions): IntegrationClientAdapter;
/** Prévia da cor nos dois modos, com as cores derivadas de verdade (as mesmas do layout). */
export declare function ThemePreview({ primaria, defaultPrimary, hueShift }: {
    primaria: string;
    defaultPrimary: string;
    hueShift?: ThemeHueShift;
}): import("react").JSX.Element;
/**
 * Modo da pessoa (Claro/Escuro): o servidor já aplicou o guardado no `<html>` (cookie); aqui só se lê e troca. A troca
 * vale na hora (atributos do `<html>`) e fica guardada neste navegador.
 */
export declare function useThemeMode(storageKey?: string): {
    mode: ThemeMode;
    setMode: (next: ThemeMode) => void;
    toggle: () => void;
};
/**
 * Aplica o modo padrão do app a quem ainda não escolheu neste navegador (monte uma vez no layout, com o padrão vindo
 * do servidor). Com `"system"`, acompanha a troca do sistema operacional até a pessoa escolher no `ThemeModeToggle`.
 * Reaplica quando o padrão muda (aviso em tempo real → layout recarregado), antes de pintar.
 */
export declare function ThemeModeDefaultSync({ defaultMode, storageKey }: {
    defaultMode: ThemeModePreference;
    storageKey?: string;
}): null;
/** Botão de ícone que alterna Claro/Escuro (sol/lua, com troca animada). */
export declare function ThemeModeToggle({ className, storageKey }: {
    className?: string;
    storageKey?: string;
}): import("react").JSX.Element;
