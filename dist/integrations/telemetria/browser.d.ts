import { type TelemetryCatalog, type TelemetryErrorType, type TelemetryOutcome } from "./catalog";
import { type TelemetryLoss, type TelemetryReleaseRef, type TelemetrySettings } from "./protocol";
/**
 * Cliente do navegador (funciona sem React). Mede interações do catálogo e envia lotes ao backend da aplicação, nunca
 * ao Prometheus. Nenhum método lança: a falha da coleta não chega à tela. O envio não gera sinal: o que se perdeu
 * segue no campo `loss` do lote seguinte.
 */
export interface TelemetryClientOptions<Name extends string = string> extends Partial<TelemetrySettings> {
    catalog: TelemetryCatalog<Name>;
    /** Rota do backend da própria aplicação (ex.: `/api/telemetry`). */
    endpoint: string;
    /** Versão e build com que a página foi carregada. */
    release?: Partial<TelemetryReleaseRef>;
    headers?: Record<string, string>;
    fetch?: typeof fetch;
    /** Relógio em ms e sorteio, trocáveis em testes. */
    now?: () => number;
    random?: () => number;
}
export interface TelemetryInteraction {
    ok(): void;
    /** Aceita a categoria ou o erro capturado; cancelamentos viram `cancelled`. */
    error(error: unknown): void;
    cancel(): void;
}
export interface TelemetryInteractionOptions {
    /** Momento do início (mesmo relógio de `performance.now()`), quando a ação começou antes da chamada. */
    startedAt?: number;
    /** Interações do mesmo escopo dividem um só sorteio até `releaseScope` (ex.: a página e a carga dela). */
    scope?: string;
}
export interface TelemetryResult {
    outcome: TelemetryOutcome;
    durationMs: number;
    errorType?: TelemetryErrorType;
}
export type TelemetryEventListener = (event: string, operation: string) => void;
export interface TelemetryClient<Name extends string = string> {
    /** Inicia uma interação. Só o primeiro desfecho conta. */
    start(operation: Name, options?: TelemetryInteractionOptions): TelemetryInteraction;
    /** Registra uma interação já medida. */
    record(operation: Name, result: TelemetryResult): void;
    /** Sorteio da amostragem para um evento de produto fora do catálogo. `false` com a coleta desligada. */
    sampled(scope?: string): boolean;
    releaseScope(scope: string): void;
    configure(settings: Partial<TelemetrySettings>): void;
    settings(): TelemetrySettings;
    /** Eventos de produto das operações com `event`, já amostrados. Devolve o cancelamento. */
    onEvent(listener: TelemetryEventListener): () => void;
    /** Liga o envio ao sair da página. Devolve o desligamento, que envia o que sobrou. */
    attach(): () => void;
    flush(): Promise<void>;
    stats(): {
        queued: number;
        paused: boolean;
        loss: TelemetryLoss;
    };
}
/** Cliente sem efeito: usado fora do provider e em testes de tela. */
export declare const NOOP_TELEMETRY_CLIENT: TelemetryClient;
export declare function createTelemetryClient<Name extends string>(options: TelemetryClientOptions<Name>): TelemetryClient<Name>;
