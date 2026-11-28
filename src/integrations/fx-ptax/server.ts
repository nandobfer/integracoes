import type { Model } from "mongoose"
import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { getIntegrationConfig } from "../../server/config"
import { debugFetch, integrationDebug } from "../../server/debug"
import { dbConnect, loggerFor } from "../../server/services"
import { describeFetchError, fail, type IntegrationTester } from "../../server/tester"
import { FX_PTAX_INTEGRATION_ID, type FxPtaxValues } from "./index"
import { FxRateDaily, type IFxRateDaily } from "./model"
import { addDays, brasiliaDateKey, fillCalendarRates, parsePtaxPeriod, ptaxPeriodUrl, type PtaxQuote } from "./ptax"

/**
 * Servidor da PTAX: cotação de venda do Banco Central gravada por dia corrido em `fx_rates_daily`. A rotina
 * `fx-ptax-daily` preenche os dias que faltam; a leitura só lê o banco e, se faltar algum dia, pede o preenchimento em
 * segundo plano. O app injeta o aviso às telas (`onRatesUpdated`) e, se quiser, outro modelo (`model`).
 */

export { FxRateDaily, type IFxRateDaily } from "./model"

export interface FxPtaxServerOptions {
    /** Avisa as telas que novas cotações foram gravadas (ex.: evento de tempo real do app). */
    onRatesUpdated?: () => Promise<void> | void
    /** Modelo das cotações (padrão: o `FxRateDaily` da biblioteca, coleção `fx_rates_daily`). */
    model?: () => Model<IFxRateDaily>
}

let options: FxPtaxServerOptions = {}

/** Liga os ganchos do app (mescla com os já configurados). */
export function configureFxPtax(next: FxPtaxServerOptions): void {
    options = { ...options, ...next }
}

const rates = (): Model<IFxRateDaily> => options.model?.() ?? FxRateDaily
const log = () => loggerFor({ integrationId: FX_PTAX_INTEGRATION_ID, source: "ptax" })
const FX_TIMEOUT_MS = 15_000
/** A rotina relê esta janela para trás (cobre feriados e falhas recentes). */
const BACKFILL_DAYS = 45

async function notifyUpdated(): Promise<void> {
    try {
        await options.onRatesUpdated?.()
    } catch (error) {
        log().warn({ err: error instanceof Error ? error.message : String(error) }, "[fx_ptax] falha ao avisar as telas")
    }
}

/** Cotações dos dias úteis de um período (lança com a causa real). */
export async function fetchPtaxPeriod(from: string, to: string, signal?: AbortSignal): Promise<PtaxQuote[]> {
    const { baseUrl } = await getIntegrationConfig<FxPtaxValues>(FX_PTAX_INTEGRATION_ID)
    const timeout = AbortSignal.timeout(FX_TIMEOUT_MS)
    const res = await debugFetch(integrationDebug(FX_PTAX_INTEGRATION_ID), "PTAX", ptaxPeriodUrl(baseUrl, from, to), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    if (!res.ok) throw new Error(`O serviço PTAX respondeu HTTP ${res.status}`)
    return parsePtaxPeriod(await res.json())
}

/**
 * Preenche os dias de `from` a `to` (inclusive). Hoje só é gravado com a cotação do próprio dia (a PTAX sai à tarde);
 * fim de semana e feriado passados herdam o último dia útil. Devolve quantos dias foram gravados.
 */
export async function fillFxRates(from: string, to: string, signal?: AbortSignal): Promise<number> {
    await dbConnect()
    const today = brasiliaDateKey(new Date())
    const end = to > today ? today : to
    if (end < from) return 0
    // Começa uma semana antes para achar o último dia útil anterior ao período.
    const quotes = await fetchPtaxPeriod(addDays(from, -7), end, signal)
    const seed = [...quotes].reverse().find((quote) => quote.date < from) ?? null
    const rows = fillCalendarRates(quotes, from, end, seed).filter((row) => row.date < today || row.quotedDate === row.date)
    if (!rows.length) return 0
    await rates().bulkWrite(rows.map((row) => ({ updateOne: { filter: { date: row.date }, update: { $set: { usdBrl: row.usdBrl, quotedDate: row.quotedDate, fetchedAt: new Date() } }, upsert: true } })))
    return rows.length
}

/** Cotações gravadas do período (`AAAA-MM-DD` → R$ por US$); hoje sem cotação herda a última conhecida (sem gravar). */
export async function loadFxRates(from: string, to: string): Promise<{ rates: Map<string, number>; missing: string[] }> {
    await dbConnect()
    const docs = await rates().find({ date: { $gte: addDays(from, -7), $lte: to } }).sort({ date: 1 }).lean()
    const known = new Map(docs.map((doc) => [doc.date, doc.usdBrl]))
    const result = new Map<string, number>()
    const missing: string[] = []
    const today = brasiliaDateKey(new Date())
    let last: number | null = null
    for (let date = addDays(from, -7); date <= to; date = addDays(date, 1)) {
        const own = known.get(date)
        if (own !== undefined) last = own
        if (date < from) continue
        if (own !== undefined) result.set(date, own)
        else if (date >= today && last !== null) result.set(date, last)
        else missing.push(date)
    }
    return { rates: result, missing }
}

const inflight = new Set<string>()

/** Preenche em segundo plano os dias que faltaram numa leitura e avisa as telas. */
export function requestFxBackfill(missing: string[]): void {
    if (!missing.length) return
    const from = missing[0]!
    const to = missing[missing.length - 1]!
    const key = `${from}:${to}`
    if (inflight.has(key)) return
    inflight.add(key)
    void fillFxRates(from, to)
        .then(async (count) => {
            if (count > 0) await notifyUpdated()
        })
        .catch((error: unknown) => log().warn({ from, to, err: error instanceof Error ? error.message : String(error) }, "[fx_ptax] preenchimento da PTAX falhou"))
        .finally(() => inflight.delete(key))
}

/** Rotina `fx-ptax-daily`: grava os últimos dias que faltam (e o de hoje, quando a PTAX já saiu). */
export async function runFxPtaxRoutine(): Promise<string> {
    const today = brasiliaDateKey(new Date())
    const from = addDays(today, -BACKFILL_DAYS)
    await dbConnect()
    const have = new Set((await rates().find({ date: { $gte: from, $lte: today } }).select({ date: 1 }).lean()).map((doc) => doc.date))
    let first: string | null = null
    for (let date = from; date <= today; date = addDays(date, 1)) {
        if (!have.has(date)) {
            first = date
            break
        }
    }
    if (!first) return "PTAX em dia"
    const count = await fillFxRates(first, today)
    if (count > 0) await notifyUpdated()
    const latest = await rates().findOne({}).sort({ date: -1 }).lean()
    return `${count} dia(s) gravado(s)${latest ? `; última cotação R$ ${latest.usdBrl.toLocaleString("pt-BR", { minimumFractionDigits: 4 })} (${latest.quotedDate})` : ""}`
}

/** Teste de conexão: lê a PTAX dos últimos 10 dias. */
export const testFxPtax: IntegrationTester = async ({ emit, signal }) => {
    const today = brasiliaDateKey(new Date())
    const from = addDays(today, -10)
    emit("step", `Lendo a PTAX de ${from} a ${today} (CotacaoDolarPeriodo)`)
    let quotes: PtaxQuote[]
    try {
        quotes = await fetchPtaxPeriod(from, today, signal)
    } catch (error) {
        fail(`Não foi possível ler a PTAX: ${describeFetchError(error)}`)
    }
    const last = quotes[quotes.length - 1]
    if (!last) fail("O serviço PTAX não devolveu cotação nos últimos 10 dias")
    emit("success", `${quotes.length} cotação(ões); última: R$ ${last.usdBrl.toLocaleString("pt-BR", { minimumFractionDigits: 4 })} em ${last.date}`)
    return `PTAX disponível (última em ${last.date})`
}

/** Adaptador de servidor (teste de conexão); a rotina `fx-ptax-daily` é declarada pelo app nos Crons. */
export function fxPtaxServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & FxPtaxServerOptions = {}): IntegrationServerAdapter {
    const { onRatesUpdated, model, ...rest } = extension
    if (onRatesUpdated || model) configureFxPtax({ ...(onRatesUpdated ? { onRatesUpdated } : {}), ...(model ? { model } : {}) })
    return defineIntegrationServer({ id: FX_PTAX_INTEGRATION_ID, tester: testFxPtax, ...rest })
}
