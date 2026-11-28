import { type ComponentType } from "react";
import { type IntegrationClientAdapter } from "../../react/adapter";
import { type ThemeAssetDto, type ThemeAssetInfo, type ThemeSettingsDto } from "./index";
/** Opções do app no editor do Tema: a cor de fábrica, a prévia e o ajuste de contraste dele e os arquivos de marca. */
export interface TemaClientOptions {
    defaultPrimary: string;
    assets: readonly ThemeAssetInfo[];
    /** Texto de ajuda do campo da cor. */
    primaryHelper?: string;
    /** Descrição do card da cor. */
    colorDescription?: string;
    /** Prévia da cor ainda não salva (ex.: as telas do app com a cor). */
    preview?: ComponentType<{
        primaria: string;
    }>;
    /** A cor é ajustada para leitura (contraste)? Mostra o aviso. */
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
