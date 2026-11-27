import { TestEmit, IntegrationTester } from './tester.js';
import '../core/log-format.js';

/** Tempo máximo de um teste completo, somando todas as etapas. */
declare const INTEGRATION_TEST_TIMEOUT_MS = 60000;
/** Espera antes de repetir um teste que falhou (`retries`), para uma falha passageira não virar status vermelho. */
declare const INTEGRATION_TEST_RETRY_DELAY_MS = 5000;
interface IntegrationTestResult {
    ok: boolean;
    warn?: boolean;
    latencyMs: number;
    message: string;
}
interface RunOptions {
    emit?: TestEmit;
    source: "manual" | "scheduler";
    signal?: AbortSignal;
    /** Repetições depois de uma falha (rotina periódica); o status só é gravado no fim. */
    retries?: number;
    retryDelayMs?: number;
    testers?: Partial<Record<string, IntegrationTester>>;
}
/**
 * Executa o teste de conexão de uma integração e grava o resultado como status atual.
 *
 * O mesmo caminho atende o botão "Testar conexão" (stream para o modal) e o health check
 * periódico do agendador (sem stream). Cada linha também vai para o debug da integração,
 * então quem acompanha o console da integração vê o teste acontecendo.
 */
declare function runIntegrationTest(id: string, options: RunOptions): Promise<IntegrationTestResult>;
/**
 * Health check periódico: todas as integrações (menos as desativadas), em paralelo limitado. Uma
 * falha é repetida uma vez antes de gravar o status vermelho (falha passageira não bloqueia nada).
 */
declare function runAllIntegrationHealthChecks(concurrency?: number): Promise<Record<string, IntegrationTestResult>>;

export { INTEGRATION_TEST_RETRY_DELAY_MS, INTEGRATION_TEST_TIMEOUT_MS, type IntegrationTestResult, runAllIntegrationHealthChecks, runIntegrationTest };
