import type { IntegrationLogLevel } from "../core/log-format";
export type TestEmit = (level: IntegrationLogLevel, message: string) => void;
export interface TesterContext {
    /** Id da integração testada (adaptadores por `kind` atendem várias). */
    id: string;
    emit: TestEmit;
    signal: AbortSignal;
}
/** Resultado "acessível com restrição": o teste passa, mas o status fica amarelo (`warn`). */
export interface TesterWarning {
    status: "warn";
    message: string;
}
export type TesterResult = string | TesterWarning;
/**
 * Teste de conexão de uma integração. Resolve com a mensagem de sucesso (ou com
 * {@link warnResult} quando está acessível com restrição); lança com uma mensagem acionável em
 * pt-BR quando falha.
 */
export type IntegrationTester = (ctx: TesterContext) => Promise<TesterResult>;
export declare function warnResult(message: string): TesterWarning;
export declare class IntegrationTestError extends Error {
    constructor(message: string);
}
export declare function fail(message: string): never;
/** Timeout por etapa, combinado ao sinal geral do teste. */
export declare function stepSignal(signal: AbortSignal, ms?: number): AbortSignal;
export declare function describeFetchError(error: unknown): string;
