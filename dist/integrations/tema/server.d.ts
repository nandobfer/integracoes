import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { type ThemeModePreference } from "./mode";
import { type ThemeAssetInfo, type ThemeColorValues, type ThemeDefaultModeValues, type ThemeSettingsDto } from "./index";
/**
 * Servidor do Tema: cor primária (versão otimista, 409 quando outra pessoa salvou antes) e arquivos de marca (salvos
 * na hora, sem mexer na versão da cor). Toda gravação é auditada e avisa as telas (`onThemeChanged`). O app injeta o
 * documento (`store`), o storage (`files`), os arquivos aceitos e a rota pública dos arquivos.
 */
export interface StoredThemeAsset {
    key: string;
    contentType: string;
    atualizadoEm: Date | string;
}
export interface StoredTheme {
    primaria: string | null;
    version: number;
    assets: Partial<Record<string, StoredThemeAsset | null>>;
    /** Modo padrão salvo (`null`/ausente = o de fábrica, `defaultMode`). */
    modoPadrao?: ThemeModePreference | null;
    /** Versão otimista do modo padrão (separada da versão da cor). */
    modoVersion?: number;
}
export interface ThemeStore {
    read(): Promise<StoredTheme | null>;
    /** Grava a cor se a versão ainda for `expectedVersion` (cria o documento na primeira vez); devolve se gravou. */
    writeColor(primaria: string | null, expectedVersion: number, actorId: string): Promise<boolean>;
    /** Grava (ou limpa, com `null`) um arquivo, sem mexer na versão da cor. */
    writeAsset(asset: string, value: StoredThemeAsset | null, actorId: string): Promise<void>;
    /**
     * Opcional (liga o modo padrão): grava o modo se `modoVersion` ainda for `expectedVersion` (cria o documento na
     * primeira vez), sem mexer na versão da cor; devolve se gravou.
     */
    writeDefaultMode?(modoPadrao: ThemeModePreference, expectedVersion: number, actorId: string): Promise<boolean>;
}
export interface ThemeFiles {
    upload(key: string, body: Buffer, contentType: string): Promise<void>;
    remove(key: string): Promise<void>;
    /** O arquivo existe no storage? (teste de conexão) */
    exists(key: string): Promise<boolean>;
}
export interface TemaServerOptions {
    store: ThemeStore;
    files: ThemeFiles;
    assets: readonly ThemeAssetInfo[];
    /** Rota pública de um arquivo enviado (com a versão, para o navegador e o CDN não segurarem o antigo). */
    assetRoute(asset: string, version: string): string;
    /** Prefixo das chaves no storage (padrão `platform/brand`). */
    keyPrefix?: string;
    /** Entidade e id gravados na auditoria (padrão `Tema`/`tema`). */
    auditEntity?: string;
    auditEntityId?: string;
    /** Avisa as telas abertas (depois de gravado e auditado). Falha só vira aviso no log. */
    onThemeChanged?(version: number): Promise<void> | void;
    /** Modo padrão de fábrica, enquanto nada foi salvo (padrão `DEFAULT_THEME_MODE`). */
    defaultMode?: ThemeModePreference;
}
export declare const THEME_CONFLICT_MESSAGE = "O tema foi alterado por outra pessoa. Recarregue e revise antes de salvar.";
export declare const THEME_MODE_CONFLICT_MESSAGE = "O modo padr\u00E3o foi alterado por outra pessoa. Recarregue e revise antes de salvar.";
export declare function getThemeSettings(): Promise<ThemeSettingsDto>;
/** Arquivo enviado (`null` = vale o padrão de fábrica), para a rota pública do app. */
export declare function getThemeAssetFile(asset: string): Promise<{
    key: string;
    contentType: string;
} | null>;
/** Troca a cor primária (`null` = cor de fábrica). Versão otimista: 409 quando outra pessoa salvou antes. */
export declare function updateThemeColor(input: ThemeColorValues, actorId: string): Promise<{
    primaria: string | null;
    version: number;
}>;
/**
 * Troca o modo padrão do app (vale para quem ainda não escolheu Claro/Escuro no próprio navegador). Versão otimista
 * própria: 409 quando outra pessoa salvou antes; a versão da cor não muda.
 */
export declare function updateThemeDefaultMode(input: ThemeDefaultModeValues, actorId: string): Promise<{
    modoPadrao: ThemeModePreference;
    modoVersion: number;
}>;
/** Envia um arquivo de marca (PNG/JPG/SVG/WEBP até 1 MB) para `<prefixo>/{arquivo}-{timestamp}.{ext}`. */
export declare function uploadThemeAsset(asset: string, file: File, actorId: string): Promise<ThemeSettingsDto>;
/** Volta o arquivo ao padrão de fábrica (apaga o enviado do storage). */
export declare function resetThemeAsset(asset: string, actorId: string): Promise<ThemeSettingsDto>;
/** Teste: documento do tema legível e os arquivos enviados alcançáveis no storage. */
export declare const testTema: IntegrationTester;
/** Rota do modo padrão: só existe quando o store sabe gravá-lo. */
export declare const TEMA_MODE_ROUTE: IntegrationRoute;
export declare const TEMA_ROUTES: readonly IntegrationRoute[];
export declare function temaServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & TemaServerOptions): IntegrationServerAdapter;
