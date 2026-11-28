import { defineIntegrationServer, type IntegrationRoute, type IntegrationRouteContext, type IntegrationServerAdapter } from "../../server/adapter"
import { DomainError, failResponse, loggerFor, okResponse, parseBody, recordAudit, route } from "../../server/services"
import { warnResult, type IntegrationTester } from "../../server/tester"
import { TEMA_INTEGRATION_ID, THEME_ASSET_MAX_BYTES, THEME_ASSET_TYPES, themeAssetUrl, themeColorSchema, type ThemeAssetInfo, type ThemeColorValues, type ThemeSettingsDto } from "./index"

/**
 * Servidor do Tema: cor primária (versão otimista, 409 quando outra pessoa salvou antes) e arquivos de marca (salvos
 * na hora, sem mexer na versão da cor). Toda gravação é auditada e avisa as telas (`onThemeChanged`). O app injeta o
 * documento (`store`), o storage (`files`), os arquivos aceitos e a rota pública dos arquivos.
 */

export interface StoredThemeAsset {
    key: string
    contentType: string
    atualizadoEm: Date | string
}

export interface StoredTheme {
    primaria: string | null
    version: number
    assets: Partial<Record<string, StoredThemeAsset | null>>
}

export interface ThemeStore {
    read(): Promise<StoredTheme | null>
    /** Grava a cor se a versão ainda for `expectedVersion` (cria o documento na primeira vez); devolve se gravou. */
    writeColor(primaria: string | null, expectedVersion: number, actorId: string): Promise<boolean>
    /** Grava (ou limpa, com `null`) um arquivo, sem mexer na versão da cor. */
    writeAsset(asset: string, value: StoredThemeAsset | null, actorId: string): Promise<void>
}

export interface ThemeFiles {
    upload(key: string, body: Buffer, contentType: string): Promise<void>
    remove(key: string): Promise<void>
    /** O arquivo existe no storage? (teste de conexão) */
    exists(key: string): Promise<boolean>
}

export interface TemaServerOptions {
    store: ThemeStore
    files: ThemeFiles
    assets: readonly ThemeAssetInfo[]
    /** Rota pública de um arquivo enviado (com a versão, para o navegador e o CDN não segurarem o antigo). */
    assetRoute(asset: string, version: string): string
    /** Prefixo das chaves no storage (padrão `platform/brand`). */
    keyPrefix?: string
    /** Entidade e id gravados na auditoria (padrão `Tema`/`tema`). */
    auditEntity?: string
    auditEntityId?: string
    /** Avisa as telas abertas (depois de gravado e auditado). Falha só vira aviso no log. */
    onThemeChanged?(version: number): Promise<void> | void
}

let configured: TemaServerOptions | null = null

function options(): TemaServerOptions {
    if (!configured) throw new Error("@nandobfer/integracoes/tema: registre temaServer({ ... }) no runtime")
    return configured
}

const log = () => loggerFor({ integrationId: TEMA_INTEGRATION_ID })
const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

export const THEME_CONFLICT_MESSAGE = "O tema foi alterado por outra pessoa. Recarregue e revise antes de salvar."

function versionsOf(doc: StoredTheme | null): Record<string, string> {
    const versions: Record<string, string> = {}
    for (const asset of options().assets) {
        const stored = doc?.assets?.[asset.id]
        if (stored?.key) versions[asset.id] = new Date(stored.atualizadoEm).toISOString()
    }
    return versions
}

export async function getThemeSettings(): Promise<ThemeSettingsDto> {
    const app = options()
    const doc = await app.store.read()
    const versions = versionsOf(doc)
    const assets = Object.fromEntries(
        app.assets.map((asset) => [asset.id, { url: themeAssetUrl(asset, app.assets, versions, app.assetRoute), personalizado: Boolean(versions[asset.id]), atualizadoEm: versions[asset.id] ?? null }]),
    )
    return { primaria: doc?.primaria ?? null, version: doc?.version ?? 0, assets }
}

/** Arquivo enviado (`null` = vale o padrão de fábrica), para a rota pública do app. */
export async function getThemeAssetFile(asset: string): Promise<{ key: string; contentType: string } | null> {
    const stored = (await options().store.read())?.assets?.[asset]
    return stored?.key ? { key: stored.key, contentType: stored.contentType } : null
}

async function notify(version: number): Promise<void> {
    try {
        await options().onThemeChanged?.(version)
    } catch (error) {
        log().warn({ err: errorText(error) }, "[tema] Falha ao avisar a mudança do tema em tempo real")
    }
}

const audit = (actorId: string, antes: Record<string, unknown>, depois: Record<string, unknown>) =>
    recordAudit({ userId: actorId, entidade: options().auditEntity ?? "Tema", entidadeId: options().auditEntityId ?? TEMA_INTEGRATION_ID, acao: "ATUALIZAR", antes, depois })

/** Troca a cor primária (`null` = cor de fábrica). Versão otimista: 409 quando outra pessoa salvou antes. */
export async function updateThemeColor(input: ThemeColorValues, actorId: string): Promise<{ primaria: string | null; version: number }> {
    const app = options()
    const before = await app.store.read()
    const currentVersion = before?.version ?? 0
    if (currentVersion !== input.version) throw new DomainError(409, THEME_CONFLICT_MESSAGE, "VERSION_CONFLICT")
    if (!(await app.store.writeColor(input.primaria, input.version, actorId))) throw new DomainError(409, THEME_CONFLICT_MESSAGE, "VERSION_CONFLICT")
    const version = currentVersion + 1
    await audit(actorId, { primaria: before?.primaria ?? null }, { primaria: input.primaria })
    log().info({ by: actorId, primaria: input.primaria }, "[tema] Cor primária alterada")
    await notify(version)
    return { primaria: input.primaria, version }
}

async function saveAsset(asset: string, value: StoredThemeAsset | null, actorId: string): Promise<ThemeSettingsDto> {
    const app = options()
    const previous = (await app.store.read())?.assets?.[asset] ?? null
    await app.store.writeAsset(asset, value, actorId)
    if (previous?.key && previous.key !== value?.key) {
        await app.files.remove(previous.key).catch((error: unknown) => log().warn({ err: errorText(error), key: previous.key }, "[tema] Arquivo antigo não removido do storage"))
    }
    await audit(actorId, { [asset]: previous?.key ?? null }, { [asset]: value?.key ?? null })
    log().info({ by: actorId, asset, key: value?.key ?? null }, value ? "[tema] Arquivo de marca enviado" : "[tema] Arquivo de marca restaurado ao padrão")
    const settings = await getThemeSettings()
    await notify(settings.version)
    return settings
}

function assetInfo(asset: string): ThemeAssetInfo {
    const info = options().assets.find((item) => item.id === asset)
    if (!info) throw new DomainError(404, "Arquivo de marca desconhecido", "UNKNOWN_ASSET")
    return info
}

/** Envia um arquivo de marca (PNG/JPG/SVG/WEBP até 1 MB) para `<prefixo>/{arquivo}-{timestamp}.{ext}`. */
export async function uploadThemeAsset(asset: string, file: File, actorId: string): Promise<ThemeSettingsDto> {
    const info = assetInfo(asset)
    const extension = THEME_ASSET_TYPES[file.type]
    if (!extension) throw new DomainError(400, "Formato não suportado: envie PNG, JPG, SVG ou WEBP", "INVALID_ASSET")
    if (file.size > THEME_ASSET_MAX_BYTES) throw new DomainError(400, `${info.label}: o arquivo deve ter no máximo 1 MB`, "INVALID_ASSET")
    const key = `${options().keyPrefix ?? "platform/brand"}/${asset}-${Date.now()}.${extension}`
    await options().files.upload(key, Buffer.from(await file.arrayBuffer()), file.type)
    return saveAsset(asset, { key, contentType: file.type, atualizadoEm: new Date() }, actorId)
}

/** Volta o arquivo ao padrão de fábrica (apaga o enviado do storage). */
export async function resetThemeAsset(asset: string, actorId: string): Promise<ThemeSettingsDto> {
    assetInfo(asset)
    return saveAsset(asset, null, actorId)
}

/** Teste: documento do tema legível e os arquivos enviados alcançáveis no storage. */
export const testTema: IntegrationTester = async ({ emit }) => {
    const settings = await getThemeSettings()
    emit("success", `Cor primária: ${settings.primaria ?? "a de fábrica"}`)
    const sent = Object.keys(settings.assets).filter((asset) => settings.assets[asset]!.personalizado)
    if (!sent.length) {
        emit("success", "Logos e ícones de fábrica")
        return "Tema da plataforma carregado"
    }
    const missing: string[] = []
    for (const asset of sent) {
        const file = await getThemeAssetFile(asset)
        if (!file) continue
        emit("step", `HEAD do arquivo ${asset}`)
        const found = await options().files.exists(file.key).catch(() => false)
        if (!found) missing.push(asset)
    }
    if (missing.length) return warnResult(`Arquivo(s) de marca não encontrado(s) no storage: ${missing.join(", ")} (a tela usa o de fábrica)`)
    emit("success", `${sent.length} arquivo(s) de marca enviados e alcançáveis; os demais seguem o padrão de fábrica`)
    return "Tema da plataforma carregado"
}

const actorOf = (context: IntegrationRouteContext) => context.actor.id

export const TEMA_ROUTES: readonly IntegrationRoute[] = [
    route("GET", "tema/settings", async () => okResponse(await getThemeSettings())),
    route("PATCH", "tema/settings", async (context) => {
        const body = await parseBody(context.request, themeColorSchema)
        if (!body.ok) return body.response
        return okResponse(await updateThemeColor(body.data, actorOf(context)))
    }),
    route("POST", "tema/assets/:asset", async (context) => {
        assetInfo(context.params.asset!)
        const form = await context.request.formData().catch(() => null)
        const file = form?.get("file")
        if (!(file instanceof File)) return failResponse(400, 'Envie o arquivo no campo "file"', "MISSING_FILE")
        return okResponse(await uploadThemeAsset(context.params.asset!, file, actorOf(context)))
    }),
    route("DELETE", "tema/assets/:asset", async (context) => okResponse(await resetThemeAsset(context.params.asset!, actorOf(context)))),
]

export function temaServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & TemaServerOptions): IntegrationServerAdapter {
    const { store, files, assets, assetRoute, keyPrefix, auditEntity, auditEntityId, onThemeChanged, ...rest } = extension
    configured = { store, files, assets, assetRoute, keyPrefix, auditEntity, auditEntityId, onThemeChanged }
    return defineIntegrationServer({ id: TEMA_INTEGRATION_ID, tester: testTema, ...rest, routes: [...TEMA_ROUTES, ...(rest.routes ?? [])] })
}
