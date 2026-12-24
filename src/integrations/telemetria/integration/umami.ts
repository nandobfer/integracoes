import { createHash } from "node:crypto"
import { z } from "zod"
import { UMAMI_API_KEY_MIN_VERSION } from "./index"
import { fetchSource, readJson, TelemetrySourceError } from "./source-error"

/**
 * Leitor do Umami, só de leitura. Com chave de API, ela vale; sem ela, o usuário e a senha abrem uma sessão mantida em
 * memória. Uma chave recusada nunca cai para a senha sem aviso.
 */

const SOURCE = "o Umami"

export interface UmamiAccess {
    url?: string
    apiKey?: string
    username?: string
    password?: string
}

export interface UmamiWebsite {
    id: string
    name: string
    domain: string | null
}

/** Hora só até 48 h: acima disso, o Umami troca a unidade sem avisar. */
export interface UmamiSeriesRange {
    startAt: number
    endAt: number
    unit: "hour" | "day"
    /** Fuso IANA dos grupos (ex.: `America/Sao_Paulo`). */
    timezone: string
}

export interface UmamiSeriesPoint {
    /** Início do grupo no fuso pedido: `AAAA-MM-DD` ou `AAAA-MM-DDTHH:00`. */
    bucket: string
    count: number
}

export interface UmamiReader {
    websites(signal?: AbortSignal): Promise<UmamiWebsite[]>
    pageviews(websiteId: string, startAt: number, endAt: number, signal?: AbortSignal): Promise<number>
    /** Eventos personalizados por nome. */
    events(websiteId: string, startAt: number, endAt: number, signal?: AbortSignal): Promise<{ name: string; count: number }[]>
    /** Os mesmos eventos, só os enviados com esta `tag` (ex.: o build da página). */
    eventsByTag(websiteId: string, tag: string, startAt: number, endAt: number, signal?: AbortSignal): Promise<{ name: string; count: number }[]>
    /** Páginas vistas ao longo do tempo. Só grupos com visitas. */
    pageviewSeries(websiteId: string, range: UmamiSeriesRange, signal?: AbortSignal): Promise<UmamiSeriesPoint[]>
    /** Eventos personalizados ao longo do tempo. */
    eventSeries(websiteId: string, range: UmamiSeriesRange, signal?: AbortSignal): Promise<(UmamiSeriesPoint & { name: string })[]>
}

const loginSchema = z.object({ token: z.string().min(1).optional(), requiresTwoFactor: z.boolean().optional() })
const websitesSchema = z.object({ data: z.array(z.object({ id: z.string(), name: z.string(), domain: z.string().nullish() })) })
const teamsSchema = z.object({ data: z.array(z.object({ id: z.string() })) })
// A v2 devolve `{ value }`; a v3, o número.
const statsSchema = z.object({ pageviews: z.union([z.coerce.number(), z.object({ value: z.coerce.number() }).transform(({ value }) => value)]) })
const metricsSchema = z.array(z.object({ x: z.string().nullable(), y: z.coerce.number() }))

const pageviewSeriesSchema = z.object({ pageviews: z.array(z.object({ x: z.string(), y: z.coerce.number() })) })
const eventSeriesSchema = z.array(z.object({ x: z.string(), t: z.string(), y: z.coerce.number() }))

const MAX_HOUR_RANGE_MS = 48 * 3_600_000
const MAX_DAY_RANGE_MS = 180 * 86_400_000
const TIMEZONE = /^[A-Za-z0-9_+/-]{1,50}$/

/** O Umami varia o separador, o sufixo e a precisão conforme o banco e o fuso. */
function bucketOf(value: string, unit: UmamiSeriesRange["unit"]): string | null {
    const match = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}))?/.exec(value)
    if (!match) return null
    return unit === "day" ? match[1] : `${match[1]}T${match[2] ?? "00"}:00`
}

function seriesQuery({ startAt, endAt, unit, timezone }: UmamiSeriesRange): string {
    const max = unit === "hour" ? MAX_HOUR_RANGE_MS : MAX_DAY_RANGE_MS
    if (!(endAt > startAt) || endAt - startAt > max || !TIMEZONE.test(timezone)) throw new TelemetrySourceError("unconfigured", "Intervalo inválido para a consulta ao Umami")
    return `startAt=${startAt}&endAt=${endAt}&unit=${unit}&timezone=${encodeURIComponent(timezone)}`
}

const tokens = new Map<string, string>()
const sessionKey = (base: string, access: UmamiAccess) => createHash("sha256").update(JSON.stringify([base, access.username, access.password])).digest("hex")

const TAG = /^[A-Za-z0-9._+-]{1,50}$/
const PAGE = "page=1&pageSize=100"

export function umamiReader(access: UmamiAccess): UmamiReader {
    const base = access.url?.trim().replace(/\/+$/, "")
    const apiKey = access.apiKey?.trim()

    async function login(signal?: AbortSignal): Promise<string> {
        const response = await fetchSource(
            SOURCE,
            `${base}/api/auth/login`,
            { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ username: access.username, password: access.password }) },
            signal,
        )
        if (response.status === 401 || response.status === 403) throw new TelemetrySourceError("denied", "O Umami recusou o usuário ou a senha")
        if (!response.ok) throw new TelemetrySourceError("transport", `O Umami respondeu com erro (HTTP ${response.status})`)
        const parsed = loginSchema.safeParse(await readJson(SOURCE, response))
        if (parsed.success && parsed.data.requiresTwoFactor) throw new TelemetrySourceError("denied", "Este usuário usa verificação em duas etapas. Use uma chave de API do Umami")
        if (!parsed.success || !parsed.data.token) throw new TelemetrySourceError("transport", "O Umami respondeu num formato inesperado. Confira o endereço")
        return parsed.data.token
    }

    async function request(path: string, token: string, signal?: AbortSignal) {
        return fetchSource(SOURCE, `${base}${path}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }, signal)
    }

    async function get<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal): Promise<T> {
        if (!base) throw new TelemetrySourceError("unconfigured", "Informe o endereço do Umami")
        if (!apiKey && !(access.username && access.password)) throw new TelemetrySourceError("unconfigured", "Informe uma chave de API ou o usuário e a senha do Umami")
        let response: Response
        if (apiKey) {
            response = await request(path, apiKey, signal)
            if (response.status === 401) throw new TelemetrySourceError("denied", `O Umami recusou a chave de API. Confira a chave e se o Umami está na versão ${UMAMI_API_KEY_MIN_VERSION} ou mais recente`)
        } else {
            const key = sessionKey(base, access)
            const cached = tokens.get(key)
            let token = cached ?? (await login(signal))
            response = await request(path, token, signal)
            // Sessão guardada que expirou: entra de novo uma única vez.
            if (response.status === 401 && cached) {
                token = await login(signal)
                response = await request(path, token, signal)
            }
            if (response.status === 401) tokens.delete(key)
            else tokens.set(key, token)
        }
        if (response.status === 401 || response.status === 403) throw new TelemetrySourceError("denied", "O acesso configurado não pode ler este site no Umami")
        if (!response.ok) throw new TelemetrySourceError("transport", `O Umami respondeu com erro (HTTP ${response.status})`)
        const parsed = schema.safeParse(await readJson(SOURCE, response))
        if (!parsed.success) throw new TelemetrySourceError("transport", "O Umami respondeu num formato inesperado. Confira o endereço")
        return parsed.data
    }

    const sitePath = (websiteId: string, path: string) => `/api/websites/${encodeURIComponent(websiteId)}/${path}`

    async function events(websiteId: string, filter: string, signal?: AbortSignal) {
        const rows = await get(sitePath(websiteId, `metrics?type=event&${filter}&limit=100`), metricsSchema, signal)
        return rows.flatMap(({ x, y }) => (x ? [{ name: x, count: y }] : []))
    }

    return {
        // Sites do próprio usuário e os das equipes dele (um usuário só de leitura enxerga pela equipe).
        async websites(signal) {
            const own = await get(`/api/me/websites?${PAGE}`, websitesSchema, signal)
            const teams = await get(`/api/me/teams?${PAGE}`, teamsSchema, signal)
            const shared = await Promise.all(teams.data.map(({ id }) => get(`/api/teams/${encodeURIComponent(id)}/websites?${PAGE}`, websitesSchema, signal)))
            const sites = new Map([own, ...shared].flatMap(({ data }) => data).map((site) => [site.id, { id: site.id, name: site.name, domain: site.domain ?? null }]))
            return [...sites.values()]
        },
        async pageviews(websiteId, startAt, endAt, signal) {
            return (await get(sitePath(websiteId, `stats?startAt=${startAt}&endAt=${endAt}`), statsSchema, signal)).pageviews
        },
        events: (websiteId, startAt, endAt, signal) => events(websiteId, `startAt=${startAt}&endAt=${endAt}`, signal),
        async eventsByTag(websiteId, tag, startAt, endAt, signal) {
            // A vírgula separa valores no filtro do Umami, que guarda até 50 caracteres.
            if (!TAG.test(tag)) throw new TelemetrySourceError("unconfigured", "Tag inválida para a consulta ao Umami")
            return events(websiteId, `startAt=${startAt}&endAt=${endAt}&tag=eq.${encodeURIComponent(tag)}`, signal)
        },
        async pageviewSeries(websiteId, range, signal) {
            const { pageviews } = await get(sitePath(websiteId, `pageviews?${seriesQuery(range)}`), pageviewSeriesSchema, signal)
            return pageviews.flatMap(({ x, y }) => {
                const bucket = bucketOf(x, range.unit)
                return bucket ? [{ bucket, count: y }] : []
            })
        },
        async eventSeries(websiteId, range, signal) {
            const rows = await get(sitePath(websiteId, `events/series?${seriesQuery(range)}`), eventSeriesSchema, signal)
            return rows.flatMap(({ x, t, y }) => {
                const bucket = bucketOf(t, range.unit)
                return bucket ? [{ bucket, name: x, count: y }] : []
            })
        },
    }
}
