import type { Model } from "mongoose"
import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { getIntegrationConfig } from "../../server/config"
import { debugFetch, integrationDebug } from "../../server/debug"
import { dbConnect, loggerFor } from "../../server/services"
import { describeFetchError, fail, type IntegrationTester } from "../../server/tester"
import { parseModelsDevCatalog, type ModelsDevCatalog } from "./catalog"
import { MODELS_DEV_INTEGRATION_ID, type ModelsDevValues } from "./index"
import { AiPriceCatalog, type IAiPriceCatalog } from "./model"

/**
 * Servidor do models.dev e das cópias de catálogos de preço. `loadPriceCatalog` serve a qualquer fonte pública: lê com
 * prazo próprio, guarda em memória por 6 h e grava a última cópia boa em `ai_price_catalogs` (no máximo 1 vez por
 * hora). Fonte que falha: vale a cópia em memória, depois a do banco, com aviso no log; sem cópia, `null`. A falha fica
 * registrada por `PRICE_CATALOG_FAILURE_BACKOFF_MS`: nessa janela não há nova busca (nem novo aviso). Cancelamento de
 * quem pediu propaga.
 */

export { AiPriceCatalog, type IAiPriceCatalog } from "./model"

export const PRICE_CATALOG_TIMEOUT_MS = 8_000
const CATALOG_TTL_MS = 6 * 60 * 60_000
const PERSIST_EVERY_MS = 60 * 60_000
/** Depois de uma falha da fonte, as leituras seguintes usam a cópia (ou ficam sem preço) por este prazo. */
export const PRICE_CATALOG_FAILURE_BACKOFF_MS = 90_000

export interface CatalogCopy<T> {
    data: T
    at: string
}

export interface ModelsDevServerOptions {
    /** Modelo das cópias (padrão: o `AiPriceCatalog` da biblioteca, coleção `ai_price_catalogs`). */
    model?: () => Model<IAiPriceCatalog>
}

let options: ModelsDevServerOptions = {}

export function configureModelsDev(next: ModelsDevServerOptions): void {
    options = { ...options, ...next }
}

const catalogs = (): Model<IAiPriceCatalog> => options.model?.() ?? AiPriceCatalog
const log = () => loggerFor({ feature: "pricing" })

type LoadedCopy = CatalogCopy<unknown> & { loadedAt: number }

interface PricingStore {
    copies: Map<string, LoadedCopy>
    persistedAt: Map<string, number>
    failedAt: Map<string, number>
}

const globalStore = globalThis as typeof globalThis & { __integracoesPriceCatalogs?: PricingStore }
const store = (): PricingStore => (globalStore.__integracoesPriceCatalogs ??= { copies: new Map(), persistedAt: new Map(), failedAt: new Map() })

/** Somente testes: zera as cópias em memória. */
export function resetPriceCatalogsForTests(): void {
    globalStore.__integracoesPriceCatalogs = undefined
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
    const timeout = AbortSignal.timeout(ms)
    return signal ? AbortSignal.any([signal, timeout]) : timeout
}

/** Grava a cópia boa da fonte (no máximo 1 vez por hora por processo); falha só vira aviso. */
export async function persistCatalogCopy(source: string, data: unknown): Promise<void> {
    const state = store()
    if (Date.now() - (state.persistedAt.get(source) ?? 0) < PERSIST_EVERY_MS) return
    state.persistedAt.set(source, Date.now())
    try {
        await dbConnect()
        await catalogs().updateOne({ source }, { $set: { data, fetchedAt: new Date() } }, { upsert: true })
    } catch (error) {
        log().warn({ source, err: errorText(error) }, "[pricing] falha ao gravar a cópia do catálogo de preços")
    }
}

/** Última cópia gravada da fonte (`null` sem cópia ou sem banco). */
export async function storedCatalogCopy<T>(source: string): Promise<CatalogCopy<T> | null> {
    try {
        await dbConnect()
        const doc = await catalogs().findOne({ source }).lean()
        return doc?.data ? { data: doc.data as T, at: new Date(doc.fetchedAt).toISOString() } : null
    } catch (error) {
        log().warn({ source, err: errorText(error) }, "[pricing] cópia do catálogo de preços indisponível no banco")
        return null
    }
}

/** Catálogo de uma fonte pública (ver o comentário do módulo). `fresh` (teste da integração) sempre busca. */
export async function loadPriceCatalog<T>(source: string, label: string, fetchCatalog: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal, fresh = false): Promise<CatalogCopy<T> | null> {
    const state = store()
    const cached = state.copies.get(source) as (CatalogCopy<T> & { loadedAt: number }) | undefined
    if (!fresh && cached && Date.now() - cached.loadedAt < CATALOG_TTL_MS) return cached
    if (!fresh && Date.now() - (state.failedAt.get(source) ?? -Infinity) < PRICE_CATALOG_FAILURE_BACKOFF_MS) return cached ?? null
    try {
        const data = await fetchCatalog(withTimeout(signal, PRICE_CATALOG_TIMEOUT_MS))
        const copy = { data, at: new Date().toISOString(), loadedAt: Date.now() }
        state.copies.set(source, copy)
        state.failedAt.delete(source)
        void persistCatalogCopy(source, data)
        return copy
    } catch (error) {
        if (signal?.aborted) throw error
        state.failedAt.set(source, Date.now())
        if (cached) {
            log().warn({ source, err: errorText(error) }, `[pricing] ${label} indisponível; usando o último catálogo de preços lido`)
            return cached
        }
        const stored = await storedCatalogCopy<T>(source)
        if (stored) {
            log().warn({ source, err: errorText(error), at: stored.at }, `[pricing] ${label} indisponível; usando a cópia do catálogo de preços gravada no banco`)
            state.copies.set(source, { ...stored, loadedAt: 0 })
            return stored
        }
        log().warn({ source, err: errorText(error) }, `[pricing] ${label} indisponível e sem cópia anterior: sem preço`)
        return null
    }
}

/** Catálogo do models.dev (Anthropic, OpenAI, Gemini). `fresh` relê (teste da integração). */
export function loadModelsDevCatalog(signal?: AbortSignal, loadOptions: { fresh?: boolean } = {}): Promise<CatalogCopy<ModelsDevCatalog> | null> {
    return loadPriceCatalog(
        "models.dev",
        "models.dev",
        async (timed) => {
            const { apiUrl } = await getIntegrationConfig<ModelsDevValues>(MODELS_DEV_INTEGRATION_ID)
            const res = await debugFetch(integrationDebug(MODELS_DEV_INTEGRATION_ID), "models.dev", apiUrl, { headers: { Accept: "application/json" }, cache: "no-store", signal: timed })
            if (!res.ok) throw new Error(`O models.dev respondeu HTTP ${res.status}`)
            const catalog = parseModelsDevCatalog(await res.json())
            if (!Object.values(catalog).some((models) => models && Object.keys(models).length)) throw new Error("Catálogo do models.dev sem os provedores esperados")
            return catalog
        },
        signal,
        loadOptions.fresh,
    )
}

/** Teste de conexão: relê o catálogo agora e conta os modelos com preço. */
export const testModelsDev: IntegrationTester = async ({ emit, signal }) => {
    emit("step", "Lendo o catálogo de preços do models.dev")
    const copy = await loadModelsDevCatalog(signal, { fresh: true }).catch((error: unknown) => fail(`Não foi possível ler o models.dev: ${describeFetchError(error)}`))
    if (!copy) fail("O models.dev não respondeu e não há cópia anterior do catálogo")
    const counts = Object.entries(copy.data).map(([provider, models]) => `${provider}: ${Object.keys(models ?? {}).length}`)
    emit("success", `Modelos com preço — ${counts.join(" · ")}`)
    const ageMs = Date.now() - Date.parse(copy.at)
    if (ageMs > 60_000) fail(`O models.dev não respondeu agora; vale a cópia de ${copy.at}`)
    return `Catálogo de preços disponível (${counts.join(", ")})`
}

export function modelsDevServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & ModelsDevServerOptions = {}): IntegrationServerAdapter {
    const { model, ...rest } = extension
    if (model) configureModelsDev({ model })
    return defineIntegrationServer({ id: MODELS_DEV_INTEGRATION_ID, tester: testModelsDev, ...rest })
}
