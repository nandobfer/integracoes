import { telemetryOutcomesOf, type TelemetryCatalog, type TelemetryErrorType, type TelemetryOutcome } from "./catalog"
import { clampDuration, emptyTelemetryLoss, normalizeSampleRate, TELEMETRY_CLIENT_LIMITS as LIMITS, TELEMETRY_PROTOCOL_VERSION, type TelemetryBatch, type TelemetryIngestReply, type TelemetryLoss, type TelemetryReleaseRef, type TelemetrySettings, type TelemetrySignal } from "./protocol"
import { isTelemetryCancellation, telemetryErrorType } from "./errors"

/**
 * Cliente do navegador (funciona sem React). Mede interações do catálogo e envia lotes ao backend da aplicação, nunca
 * ao Prometheus. Nenhum método lança: a falha da coleta não chega à tela. O envio não gera sinal: o que se perdeu
 * segue no campo `loss` do lote seguinte.
 */

export interface TelemetryClientOptions<Name extends string = string> extends Partial<TelemetrySettings> {
    catalog: TelemetryCatalog<Name>
    /** Rota do backend da própria aplicação (ex.: `/api/telemetry`). */
    endpoint: string
    /** Versão e build com que a página foi carregada. */
    release?: Partial<TelemetryReleaseRef>
    headers?: Record<string, string>
    fetch?: typeof fetch
    /** Relógio em ms e sorteio, trocáveis em testes. */
    now?: () => number
    random?: () => number
}

export interface TelemetryInteraction {
    ok(): void
    /** Aceita a categoria ou o erro capturado; cancelamentos viram `cancelled`. */
    error(error: unknown): void
    cancel(): void
}

export interface TelemetryInteractionOptions {
    /** Momento do início (mesmo relógio de `performance.now()`), quando a ação começou antes da chamada. */
    startedAt?: number
    /** Interações do mesmo escopo dividem um só sorteio até `releaseScope` (ex.: a página e a carga dela). */
    scope?: string
}

export interface TelemetryResult {
    outcome: TelemetryOutcome
    durationMs: number
    errorType?: TelemetryErrorType
}

export type TelemetryEventListener = (event: string, operation: string) => void

export interface TelemetryClient<Name extends string = string> {
    /** Inicia uma interação. Só o primeiro desfecho conta. */
    start(operation: Name, options?: TelemetryInteractionOptions): TelemetryInteraction
    /** Registra uma interação já medida. */
    record(operation: Name, result: TelemetryResult): void
    /** Sorteio da amostragem para um evento de produto fora do catálogo. `false` com a coleta desligada. */
    sampled(scope?: string): boolean
    releaseScope(scope: string): void
    configure(settings: Partial<TelemetrySettings>): void
    settings(): TelemetrySettings
    /** Eventos de produto das operações com `event`, já amostrados. Devolve o cancelamento. */
    onEvent(listener: TelemetryEventListener): () => void
    /** Liga o envio ao sair da página. Devolve o desligamento, que envia o que sobrou. */
    attach(): () => void
    flush(): Promise<void>
    stats(): { queued: number; paused: boolean; loss: TelemetryLoss }
}

const NOOP_INTERACTION: TelemetryInteraction = { ok: () => {}, error: () => {}, cancel: () => {} }

/** Cliente sem efeito: usado fora do provider e em testes de tela. */
export const NOOP_TELEMETRY_CLIENT: TelemetryClient = {
    start: () => NOOP_INTERACTION,
    record: () => {},
    sampled: () => false,
    releaseScope: () => {},
    configure: () => {},
    settings: () => ({ enabled: false, sampleRate: 0 }),
    onEvent: () => () => {},
    attach: () => () => {},
    flush: async () => {},
    stats: () => ({ queued: 0, paused: false, loss: emptyTelemetryLoss() }),
}

function batchId(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID()
    // Fora de HTTPS o navegador não expõe `randomUUID`; basta não repetir na mesma aba.
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12).padEnd(10, "0")}`
}

type Delivery = "accepted" | "retry" | "refused" | "blocked"

function deliveryOf(status: number): Delivery {
    if (status >= 200 && status < 300) return "accepted"
    if (status === 408 || status === 429 || status >= 500) return "retry"
    // Sem acesso ou sem rota: insistir não resolve, então pausa.
    return status === 401 || status === 403 || status === 404 ? "blocked" : "refused"
}

export function createTelemetryClient<Name extends string>(options: TelemetryClientOptions<Name>): TelemetryClient<Name> {
    const now = options.now ?? (() => performance.now())
    const random = options.random ?? Math.random
    const release: TelemetryReleaseRef = { version: options.release?.version ?? null, buildId: options.release?.buildId ?? null }
    const listeners = new Set<TelemetryEventListener>()
    const scopes = new Map<string, boolean>()

    let settings: TelemetrySettings = { enabled: options.enabled ?? false, sampleRate: normalizeSampleRate(options.sampleRate ?? 1) }
    /** Muda ao ligar e desligar: uma interação iniciada antes não conta depois. */
    let session = 0
    let queue: TelemetrySignal[] = []
    let loss = emptyTelemetryLoss()
    let pending: TelemetryBatch | null = null
    let attempts = 0
    let sending = false
    let resumeAt = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let timerAt = Number.POSITIVE_INFINITY

    const guard = (run: () => void) => {
        try {
            run()
        } catch {
            // A coleta nunca interrompe a ação medida.
        }
    }

    const draw = () => settings.enabled && settings.sampleRate > 0 && random() < settings.sampleRate

    function sampled(scope?: string): boolean {
        if (!settings.enabled) return false
        if (scope === undefined) return draw()
        const known = scopes.get(scope)
        if (known !== undefined) return known
        const value = draw()
        scopes.set(scope, value)
        return value
    }

    function schedule(delay: number) {
        if (!settings.enabled) return
        const at = Math.max(now() + delay, resumeAt)
        if (timer !== undefined && timerAt <= at) return
        clearTimeout(timer)
        timerAt = at
        timer = setTimeout(() => {
            timer = undefined
            timerAt = Number.POSITIVE_INFINITY
            void deliver()
        }, at - now())
    }

    function enqueue(signal: TelemetrySignal) {
        queue.push(signal)
        if (queue.length > LIMITS.queue) {
            queue.shift()
            loss.dropped++
        }
        // Com um lote esperando nova tentativa, o prazo dela manda.
        if (!sending && !pending) schedule(queue.length >= LIMITS.batch ? 0 : LIMITS.flushMs)
    }

    function finish(operation: Name, result: TelemetryResult) {
        const definition = options.catalog.get(operation)
        if (!definition || definition.side !== "browser" || !telemetryOutcomesOf(definition).includes(result.outcome)) return
        enqueue({
            operation,
            outcome: result.outcome,
            ...(result.outcome === "error" ? { errorType: result.errorType ?? "unknown" } : {}),
            durationMs: clampDuration(result.durationMs),
            sampleRate: settings.sampleRate,
        })
        if (result.outcome === "ok" && definition.event) {
            for (const listener of listeners) guard(() => listener(definition.event!, operation))
        }
    }

    function abandon(batch: TelemetryBatch, reason: "failed" | "refused") {
        loss[reason] += batch.signals.length
        pending = null
        attempts = 0
    }

    async function deliver(keepalive = false): Promise<void> {
        if (sending || !settings.enabled || now() < resumeAt) return
        if (!pending) {
            if (queue.length === 0) return
            pending = { v: TELEMETRY_PROTOCOL_VERSION, id: batchId(), release, loss: { ...loss }, signals: queue.splice(0, LIMITS.batch) }
        }
        const batch = pending
        const current = session
        const startedAt = now()
        const abort = new AbortController()
        const timeout = setTimeout(() => abort.abort(), LIMITS.timeoutMs)
        sending = true
        let delivery: Delivery = "retry"
        let refused = false
        let reply: Partial<TelemetryIngestReply> | null = null
        try {
            const response = await (options.fetch ?? fetch)(options.endpoint, {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json", ...options.headers },
                body: JSON.stringify(batch),
                keepalive,
                signal: abort.signal,
            })
            delivery = deliveryOf(response.status)
            refused = response.status >= 400 && response.status < 500
            if (delivery === "accepted") reply = (await response.json().catch(() => null)) as Partial<TelemetryIngestReply> | null
        } catch {
            delivery = "retry"
        } finally {
            clearTimeout(timeout)
            sending = false
        }
        // Desligada durante o envio: `configure` já descartou a fila e o lote.
        if (current !== session) {
            if (queue.length > 0) schedule(LIMITS.flushMs)
            return
        }

        if (delivery === "accepted") {
            // Só o que este lote informou sai da conta; o que se perdeu durante o envio fica para o próximo.
            loss = { dropped: loss.dropped - batch.loss.dropped, failed: loss.failed - batch.loss.failed, refused: loss.refused - batch.loss.refused, sends: loss.sends - batch.loss.sends, sendMs: loss.sendMs - batch.loss.sendMs }
            pending = null
            attempts = 0
        }
        loss.sends++
        loss.sendMs = Math.round(loss.sendMs + (now() - startedAt))

        const reason = refused ? "refused" : "failed"
        if (delivery === "refused") abandon(batch, reason)
        if (delivery === "blocked") {
            abandon(batch, reason)
            resumeAt = now() + LIMITS.pauseMs
        }
        if (delivery === "retry") {
            attempts++
            if (attempts >= LIMITS.attempts) {
                abandon(batch, reason)
                resumeAt = now() + LIMITS.pauseMs
            } else {
                schedule(LIMITS.retryMs[attempts - 1])
                return
            }
        }
        if (reply && typeof reply.enabled === "boolean") configure({ enabled: reply.enabled, ...(typeof reply.sampleRate === "number" ? { sampleRate: reply.sampleRate } : {}) })
        if (settings.enabled && queue.length > 0) schedule(queue.length >= LIMITS.batch ? 0 : LIMITS.flushMs)
    }

    function configure(next: Partial<TelemetrySettings>) {
        const enabled = next.enabled ?? settings.enabled
        const sampleRate = next.sampleRate === undefined ? settings.sampleRate : normalizeSampleRate(next.sampleRate)
        if (enabled !== settings.enabled) {
            session++
            queue = []
            pending = null
            attempts = 0
            resumeAt = 0
            loss = emptyTelemetryLoss()
            clearTimeout(timer)
            timer = undefined
            timerAt = Number.POSITIVE_INFINITY
        }
        if (enabled !== settings.enabled || sampleRate !== settings.sampleRate) scopes.clear()
        settings = { enabled, sampleRate }
    }

    return {
        start(operation, interaction = {}) {
            const { scope, startedAt = now() } = interaction
            if (!sampled(scope)) return NOOP_INTERACTION
            const current = session
            let done = false
            const end = (outcome: TelemetryOutcome, errorType?: TelemetryErrorType) =>
                guard(() => {
                    if (done || current !== session || !settings.enabled) return
                    done = true
                    finish(operation, { outcome, errorType, durationMs: now() - startedAt })
                })
            return {
                ok: () => end("ok"),
                error: (error) => (isTelemetryCancellation(error) ? end("cancelled") : end("error", typeof error === "string" ? (error as TelemetryErrorType) : telemetryErrorType(error))),
                cancel: () => end("cancelled"),
            }
        },
        record: (operation, result) =>
            guard(() => {
                if (sampled()) finish(operation, result)
            }),
        sampled,
        releaseScope: (scope) => void scopes.delete(scope),
        configure: (next) => guard(() => configure(next)),
        settings: () => settings,
        onEvent(listener) {
            listeners.add(listener)
            return () => void listeners.delete(listener)
        },
        attach() {
            const leave = () => {
                if (document.visibilityState === "hidden") void deliver(true)
            }
            document.addEventListener("visibilitychange", leave)
            return () => {
                document.removeEventListener("visibilitychange", leave)
                void deliver(true)
            }
        },
        flush: () => deliver(),
        stats: () => ({ queued: queue.length + (pending?.signals.length ?? 0), paused: now() < resumeAt, loss: { ...loss } }),
    }
}
