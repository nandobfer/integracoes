import { IntegrationLogLevel } from '../core/log-format.js';

type TestEmit = (level: IntegrationLogLevel, message: string) => void;
interface TesterContext {
    /** Id da integração testada (adaptadores por `kind` atendem várias). */
    id: string;
    emit: TestEmit;
    signal: AbortSignal;
}
/** Resultado "acessível com restrição": o teste passa, mas o status fica amarelo (`warn`). */
interface TesterWarning {
    status: "warn";
    message: string;
}
type TesterResult = string | TesterWarning;
/**
 * Teste de conexão de uma integração. Resolve com a mensagem de sucesso (ou com
 * {@link warnResult} quando está acessível com restrição); lança com uma mensagem acionável em
 * pt-BR quando falha.
 */
type IntegrationTester = (ctx: TesterContext) => Promise<TesterResult>;
declare function warnResult(message: string): TesterWarning;
declare class IntegrationTestError extends Error {
    constructor(message: string);
}
declare function fail(message: string): never;
/** Timeout por etapa, combinado ao sinal geral do teste. */
declare function stepSignal(signal: AbortSignal, ms?: number): AbortSignal;
declare function describeFetchError(error: unknown): string;

export { IntegrationTestError, type IntegrationTester, type TestEmit, type TesterContext, type TesterResult, type TesterWarning, describeFetchError, fail, stepSignal, warnResult };
