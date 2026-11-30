import { DomainError } from "../../core/errors"
import { getIntegration } from "../../server/config"
import { integrationDebug } from "../../server/debug"
import { GOTENBERG_DEFAULT_TIMEOUT_SECONDS, GOTENBERG_INTEGRATION_ID, type GotenbergValues } from "./index"

/**
 * Cliente do Gotenberg: HTML → PDF e HTML → PNG pelo Chromium do serviço. URL e tempo limite vêm da
 * integração "Gotenberg (PDF)", resolvidos por chamada. Envio multipart com `fetch` + `FormData` nativos.
 *
 * O debug registra só rota, tamanho do HTML, campos do formulário, status e duração — nunca o conteúdo.
 */

const dbg = integrationDebug(GOTENBERG_INTEGRATION_ID)

export const GOTENBERG_PDF_ROUTE = "/forms/chromium/convert/html"
export const GOTENBERG_SCREENSHOT_ROUTE = "/forms/chromium/screenshot/html"
/** Teto do `GET /health` (o tempo limite da conversão vale só quando é menor). */
export const GOTENBERG_HEALTH_TIMEOUT_MS = 10_000

/** Campos do formulário do Gotenberg (`paperWidth`, `scale`, `width`, `format`…), já como texto. */
export type GotenbergFormFields = Record<string, string>

export interface GotenbergTarget {
    baseUrl: string
    timeoutMs: number
}

export async function gotenbergTarget(): Promise<GotenbergTarget> {
    const { values } = await getIntegration<GotenbergValues>(GOTENBERG_INTEGRATION_ID)
    const baseUrl = values.url?.trim().replace(/\/+$/, "")
    if (!baseUrl) throw new DomainError(503, "A integração Gotenberg (PDF) não está configurada: informe a URL interna em Integrações › Gotenberg (PDF).", "GOTENBERG_NOT_CONFIGURED")
    const seconds = Number(values.timeoutSeconds) > 0 ? Number(values.timeoutSeconds) : GOTENBERG_DEFAULT_TIMEOUT_SECONDS
    return { baseUrl, timeoutMs: seconds * 1000 }
}

function formOf(html: string, fields: GotenbergFormFields): FormData {
    const form = new FormData()
    form.append("files", new Blob([html], { type: "text/html" }), "index.html")
    for (const [key, value] of Object.entries(fields)) form.append(key, value)
    return form
}

async function post(route: string, html: string, fields: GotenbergFormFields, signal?: AbortSignal): Promise<Buffer> {
    const { baseUrl, timeoutMs } = await gotenbergTarget()
    const startedAt = Date.now()
    dbg.request(`POST ${route}`, { htmlBytes: Buffer.byteLength(html), ...fields })
    const timeout = AbortSignal.timeout(timeoutMs)
    let response: Response
    try {
        response = await fetch(`${baseUrl}${route}`, { method: "POST", body: formOf(html, fields), signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
    } catch (error) {
        dbg.error(`Falha de rede em ${route} após ${Date.now() - startedAt} ms`, error)
        if (signal?.aborted) throw error
        if (timeout.aborted) throw new DomainError(504, `O Gotenberg não respondeu em ${Math.round(timeoutMs / 1000)} s: tente de novo ou aumente o tempo limite em Integrações › Gotenberg (PDF).`, "GOTENBERG_TIMEOUT")
        throw new DomainError(502, "Não foi possível falar com o Gotenberg: confira a URL interna da integração e se o serviço está no ar.", "GOTENBERG_UNREACHABLE")
    }
    if (!response.ok) {
        const detail = (await response.text().catch(() => "")).replace(/\s+/g, " ").trim().slice(0, 200)
        dbg.error(`HTTP ${response.status} em ${route} após ${Date.now() - startedAt} ms`, undefined, { status: response.status, detail })
        throw new DomainError(502, `O Gotenberg recusou a conversão (HTTP ${response.status})${detail ? `: ${detail}` : ""}.`, "GOTENBERG_FAILED")
    }
    const body = Buffer.from(await response.arrayBuffer())
    dbg.response(`${route}: HTTP ${response.status} em ${Date.now() - startedAt} ms`, { bytes: body.length, scale: fields.scale })
    return body
}

/** HTML → PDF (`POST /forms/chromium/convert/html`). */
export function convertHtml(html: string, fields: GotenbergFormFields = {}, signal?: AbortSignal): Promise<Buffer> {
    return post(GOTENBERG_PDF_ROUTE, html, fields, signal)
}

export const GOTENBERG_OFFICE_ROUTE = "/forms/libreoffice/convert"

/**
 * Documento do Office/LibreOffice (DOCX, ODT…) → PDF (`POST /forms/libreoffice/convert`). Exige a imagem do Gotenberg
 * COM o LibreOffice (a variante `-chromium` não tem a rota e responde 404).
 */
export async function convertOfficeDocument(body: Buffer, filename: string, signal?: AbortSignal): Promise<Buffer> {
    const { baseUrl, timeoutMs } = await gotenbergTarget()
    const form = new FormData()
    form.append("files", new Blob([new Uint8Array(body)]), filename)
    const timeout = AbortSignal.timeout(timeoutMs)
    let response: Response
    try {
        response = await fetch(`${baseUrl}${GOTENBERG_OFFICE_ROUTE}`, { method: "POST", body: form, signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
    } catch (error) {
        if (signal?.aborted) throw error
        throw new DomainError(502, "Não foi possível falar com o Gotenberg para converter o documento.", "GOTENBERG_UNREACHABLE")
    }
    if (!response.ok) throw new DomainError(502, response.status === 404 ? "O Gotenberg configurado não tem o LibreOffice (conversão de DOCX/ODT)." : `O Gotenberg recusou a conversão (HTTP ${response.status}).`, "GOTENBERG_FAILED")
    return Buffer.from(await response.arrayBuffer())
}

/** HTML → imagem (`POST /forms/chromium/screenshot/html`). */
export function screenshotHtml(html: string, fields: GotenbergFormFields = {}, signal?: AbortSignal): Promise<Buffer> {
    return post(GOTENBERG_SCREENSHOT_ROUTE, html, fields, signal)
}

export interface GotenbergHealth {
    status: string
    chromium: string | null
}

/** `GET /health` (teste da integração). O Gotenberg responde 503 com o corpo quando o Chromium cai. */
export async function gotenbergHealth(signal?: AbortSignal): Promise<GotenbergHealth> {
    const { baseUrl, timeoutMs } = await gotenbergTarget()
    const timeout = AbortSignal.timeout(Math.min(timeoutMs, GOTENBERG_HEALTH_TIMEOUT_MS))
    const response = await fetch(`${baseUrl}/health`, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
    const body = (await response.json().catch(() => null)) as { status?: unknown; details?: { chromium?: { status?: unknown } } } | null
    if (!response.ok && !body) throw new Error(`HTTP ${response.status}`)
    return {
        status: typeof body?.status === "string" ? body.status : `HTTP ${response.status}`,
        chromium: typeof body?.details?.chromium?.status === "string" ? body.details.chromium.status : null,
    }
}
