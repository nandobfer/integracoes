import { z } from "zod"
import { defineLibraryIntegration, type IntegrationDefinition } from "../../core/definition"
import { THEME_MODE_PREFERENCES, type ThemeModePreference } from "./mode"

/**
 * Integração "Tema" (subpath `/tema`) — parte PURA: a definição, o schema da cor (o mesmo na tela e na API), os DTOs e
 * os arquivos de marca aceitos. O documento do tema, o storage dos arquivos e o aviso em tempo real são do app
 * (`temaServer({ store, files, ... })`); a regra (versão otimista da cor, validação, auditoria) é do módulo.
 */

export * from "./color"
export * from "./derive"
export * from "./mode"

export const TEMA_INTEGRATION_ID = "tema"

/** Tipos aceitos no envio e o limite de tamanho. */
export const THEME_ASSET_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/svg+xml": "svg", "image/webp": "webp" }
export const THEME_ASSET_MAX_BYTES = 1024 * 1024

/** Um arquivo de marca do app. */
export interface ThemeAssetInfo {
    id: string
    label: string
    description: string
    /** Padrão de fábrica (URL pública). */
    fallback: string
    /** Versão para fundo claro de outro arquivo: sem envio próprio, vale o padrão só se o outro também não foi enviado. */
    lightOf?: string
}

export interface ThemeAssetDto {
    /** URL para mostrar na tela (a enviada ou o padrão de fábrica; `null` = escurece a versão principal). */
    url: string | null
    /** Foi enviado (senão, vale o padrão de fábrica). */
    personalizado: boolean
    atualizadoEm: string | null
}

export interface ThemeSettingsDto {
    /** Cor salva, ou `null` (cor de fábrica). */
    primaria: string | null
    version: number
    assets: Record<string, ThemeAssetDto>
    /** Modo padrão do app (o salvo ou o de fábrica). Ausente = o app não oferece o modo padrão (`store.writeDefaultMode`). */
    modoPadrao?: ThemeModePreference
    /** Versão otimista do modo padrão, separada da versão da cor. */
    modoVersion?: number
}

/** Cor primária (`#RRGGBB`); `null` volta à cor de fábrica. */
export const themeColorSchema = z
    .object({
        primaria: z
            .string()
            .trim()
            .regex(/^#[0-9a-fA-F]{6}$/, "Informe a cor no formato #RRGGBB")
            .transform((value) => value.toUpperCase())
            .nullable(),
        version: z.number().int().min(0),
    })
    .strict()

/** Modo padrão do app (Claro, Escuro ou o do sistema), com a versão própria. */
export const themeDefaultModeSchema = z
    .object({
        modoPadrao: z.enum(THEME_MODE_PREFERENCES as [ThemeModePreference, ...ThemeModePreference[]], { error: "Escolha Claro, Escuro ou Padrão do sistema" }),
        version: z.number().int().min(0),
    })
    .strict()

export type ThemeDefaultModeValues = z.output<typeof themeDefaultModeSchema>

export type ThemeColorInput = z.input<typeof themeColorSchema>
export type ThemeColorValues = z.output<typeof themeColorSchema>

/**
 * URL de cada arquivo para a interface. Versão para fundo claro: a enviada; senão, `null` se o arquivo principal foi
 * enviado (a interface escurece o principal); senão, o padrão de fábrica.
 */
export function themeAssetUrl(asset: ThemeAssetInfo, assets: readonly ThemeAssetInfo[], versions: Partial<Record<string, string | null>>, route: (id: string, version: string) => string): string | null {
    const version = versions[asset.id]
    if (version) return route(asset.id, version)
    if (asset.lightOf && versions[asset.lightOf]) return null
    return asset.fallback
}

export function temaIntegration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineLibraryIntegration({
        id: TEMA_INTEGRATION_ID,
        name: "Tema",
        description: "Cor e marca da plataforma",
        streamsDebugOverPusher: true,
        apiDocs: false,
        publicFields: [],
        secretFields: [],
        ...overrides,
    })
}
