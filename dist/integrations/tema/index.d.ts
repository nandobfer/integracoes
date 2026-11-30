import { z } from "zod";
import { type IntegrationDefinition } from "../../core/definition";
/**
 * Integração "Tema" (subpath `/tema`) — parte PURA: a definição, o schema da cor (o mesmo na tela e na API), os DTOs e
 * os arquivos de marca aceitos. O documento do tema, o storage dos arquivos e o aviso em tempo real são do app
 * (`temaServer({ store, files, ... })`); a regra (versão otimista da cor, validação, auditoria) é do módulo.
 */
export * from "./color";
export * from "./derive";
export * from "./mode";
export declare const TEMA_INTEGRATION_ID = "tema";
/** Tipos aceitos no envio e o limite de tamanho. */
export declare const THEME_ASSET_TYPES: Record<string, string>;
export declare const THEME_ASSET_MAX_BYTES: number;
/** Um arquivo de marca do app. */
export interface ThemeAssetInfo {
    id: string;
    label: string;
    description: string;
    /** Padrão de fábrica (URL pública). */
    fallback: string;
    /** Versão para fundo claro de outro arquivo: sem envio próprio, vale o padrão só se o outro também não foi enviado. */
    lightOf?: string;
}
export interface ThemeAssetDto {
    /** URL para mostrar na tela (a enviada ou o padrão de fábrica; `null` = escurece a versão principal). */
    url: string | null;
    /** Foi enviado (senão, vale o padrão de fábrica). */
    personalizado: boolean;
    atualizadoEm: string | null;
}
export interface ThemeSettingsDto {
    /** Cor salva, ou `null` (cor de fábrica). */
    primaria: string | null;
    version: number;
    assets: Record<string, ThemeAssetDto>;
}
/** Cor primária (`#RRGGBB`); `null` volta à cor de fábrica. */
export declare const themeColorSchema: z.ZodObject<{
    primaria: z.ZodNullable<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    version: z.ZodNumber;
}, z.core.$strict>;
export type ThemeColorInput = z.input<typeof themeColorSchema>;
export type ThemeColorValues = z.output<typeof themeColorSchema>;
/**
 * URL de cada arquivo para a interface. Versão para fundo claro: a enviada; senão, `null` se o arquivo principal foi
 * enviado (a interface escurece o principal); senão, o padrão de fábrica.
 */
export declare function themeAssetUrl(asset: ThemeAssetInfo, assets: readonly ThemeAssetInfo[], versions: Partial<Record<string, string | null>>, route: (id: string, version: string) => string): string | null;
export declare function temaIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
