import { z } from "zod";
import { defineLibraryIntegration } from "../../core/definition.js";
import { THEME_MODE_PREFERENCES } from "./mode.js";
/**
 * Integração "Tema" (subpath `/tema`) — parte PURA: a definição, o schema da cor (o mesmo na tela e na API), os DTOs e
 * os arquivos de marca aceitos. O documento do tema, o storage dos arquivos e o aviso em tempo real são do app
 * (`temaServer({ store, files, ... })`); a regra (versão otimista da cor, validação, auditoria) é do módulo.
 */
export * from "./color.js";
export * from "./derive.js";
export * from "./mode.js";
export const TEMA_INTEGRATION_ID = "tema";
/** Tipos aceitos no envio e o limite de tamanho. */
export const THEME_ASSET_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/svg+xml": "svg", "image/webp": "webp" };
export const THEME_ASSET_MAX_BYTES = 1024 * 1024;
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
    .strict();
/** Modo padrão do app (Claro, Escuro ou o do sistema), com a versão própria. */
export const themeDefaultModeSchema = z
    .object({
    modoPadrao: z.enum(THEME_MODE_PREFERENCES, { error: "Escolha Claro, Escuro ou Padrão do sistema" }),
    version: z.number().int().min(0),
})
    .strict();
/**
 * URL de cada arquivo para a interface. Versão para fundo claro: a enviada; senão, `null` se o arquivo principal foi
 * enviado (a interface escurece o principal); senão, o padrão de fábrica.
 */
export function themeAssetUrl(asset, assets, versions, route) {
    const version = versions[asset.id];
    if (version)
        return route(asset.id, version);
    if (asset.lightOf && versions[asset.lightOf])
        return null;
    return asset.fallback;
}
export function temaIntegration(overrides = {}) {
    return defineLibraryIntegration({
        id: TEMA_INTEGRATION_ID,
        name: "Tema",
        description: "Cor e marca da plataforma",
        streamsDebugOverPusher: true,
        apiDocs: false,
        publicFields: [],
        secretFields: [],
        ...overrides,
    });
}
