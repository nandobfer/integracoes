import { type TelemetryCatalog, type TelemetryErrorType, type TelemetryOperationDef, type TelemetryOutcome } from "./catalog";
import { type TelemetryIngestReply, type TelemetryRejection, type TelemetryReleaseRef, type TelemetrySettings } from "./protocol";
import { type MetricLabels } from "./runtime/registry";
import { type TelemetryDrain } from "./runtime/rollups";
/**
 * Servidor da telemetria, sem banco e sem a central: mede operações do catálogo, valida os lotes do navegador, monta o
 * texto do Prometheus e entrega os resumos por hora para o app gravar onde quiser (`drain`/`restore`).
 */
export { metricsRequestHandler, startMetricsEndpoint, type MetricsEndpointOptions } from "./runtime/endpoint";
export { isSameOrigin } from "./runtime/ingest";
export type { TelemetryRejection } from "./protocol";
export type { MetricLabels } from "./runtime/registry";
export type { TelemetryDrain, TelemetryRollup, TelemetryTransport } from "./runtime/rollups";
/** Uma medição já contada, sem dado do usuário: só valores do catálogo, tempo e release. */
export interface TelemetryMeasurement {
    operation: string;
    feature: string;
    side: TelemetryOperationDef["side"];
    outcome: TelemetryOutcome;
    errorType: TelemetryErrorType | null;
    durationMs: number;
    sampleRate: number;
    release: TelemetryReleaseRef;
    /** Epoch (ms) do fim da operação ou da chegada do lote. */
    at: number;
}
export interface TelemetryServerOptions<Name extends string> extends Partial<TelemetrySettings> {
    catalog: TelemetryCatalog<Name>;
    /**
     * Identifica o estado no processo. O mesmo `key` em bundles diferentes (instrumentação e rotas do Next) soma nos
     * mesmos contadores.
     */
    key?: string;
    /** Release deste processo, gravada nos resumos das operações do servidor. */
    release?: Partial<TelemetryReleaseRef>;
    /** Chamado a cada medição contada (servidor e navegador). Síncrono e rápido; uma falha aqui é ignorada. */
    onMeasurement?: (measurement: TelemetryMeasurement) => void;
    /**
     * Séries por processo (padrão 500, até 2.000). Com a mesma `key` em bundles diferentes, vale o maior valor pedido.
     * Confira também as amostras: cada série de histograma publica uma linha por faixa, mais três.
     */
    maxSeries?: number;
    now?: () => number;
    random?: () => number;
}
export interface TelemetryServerInteraction {
    ok(): void;
    /** Status HTTP ou erro capturado; cancelamentos viram `cancelled`. */
    error(error: unknown): void;
    cancel(): void;
}
export interface TelemetryIngestOptions {
    /** Identifica a sessão autorizada pelo app (nunca é gravada). `null` = sem acesso. */
    session: string | null;
    /** Confere se a release informada existe; a desconhecida é gravada como nula. */
    knownRelease?: (release: TelemetryReleaseRef) => boolean | Promise<boolean>;
    /**
     * Quantas versões a página está atrás do servidor (0 = a mesma); `null` = não dá para dizer. Padrão: só reconhece o
     * build deste processo.
     */
    releaseAge?: (release: TelemetryReleaseRef) => number | null | Promise<number | null>;
    /**
     * Sem `session`: identifica a sessão anterior que o app **comprovou** (ex.: cookie assinado e vencido). Só com ela a
     * recusa entra na conta, dentro do limite de lotes; um pedido anônimo é recusado sem deixar rastro.
     */
    previousSession?: string | null;
    /** Padrão: exige a origem do próprio app. Troque só para clientes que não são navegador. */
    allowOrigin?: (request: Request) => boolean;
}
export type TelemetryIngestResult = {
    status: 200;
    reply: TelemetryIngestReply;
} | {
    status: number;
    rejection: TelemetryRejection;
};
export interface TelemetryServer<Name extends string = string> {
    start(operation: Name): TelemetryServerInteraction;
    /** Mede `run` e devolve o resultado (ou relança o erro) sem alteração. */
    measure<T>(operation: Name, run: () => Promise<T>): Promise<T>;
    ingest(request: Request, options: TelemetryIngestOptions): Promise<TelemetryIngestResult>;
    /** Métricas próprias do app, no mesmo exportador. Labels com valores fechados. */
    counter(name: string, help?: string): (labels: MetricLabels, amount?: number) => void;
    histogram(name: string, options?: {
        help?: string;
        limits?: readonly number[];
    }): (labels: MetricLabels, seconds: number) => void;
    /** Texto do Prometheus. Desligada, só `telemetry_collection_enabled 0`. */
    render(extra?: () => readonly string[]): string;
    configure(settings: Partial<TelemetrySettings>): void;
    settings(): TelemetrySettings;
    drain(): TelemetryDrain;
    restore(drain: TelemetryDrain): void;
    status(): {
        lastBatchAt: number | null;
        lastSignalAt: number | null;
        series: number;
    };
}
export declare function createTelemetryServer<Name extends string>(options: TelemetryServerOptions<Name>): TelemetryServer<Name>;
/** Métricas básicas do processo Node, para o `extra` de `render`. */
export declare function processMetrics(): string[];
export declare const TELEMETRY_FLUSH_MS: 15000;
