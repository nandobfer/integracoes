import { type CcDayCredits } from "../logic";
/** Somente testes: zera a memória da série. */
export declare function resetCcSeriesCacheForTests(): void;
/** Executa com no máximo `limit` tarefas ao mesmo tempo, preservando a ordem. */
export declare function mapLimit<T, R>(items: readonly T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]>;
/**
 * Créditos do pool mensal por dia do ciclo que começa em `cycleStartMs`. `forceToday` relê o dia de hoje (botão
 * Atualizar). Só os limites dos dias que faltam na memória são consultados.
 */
export declare function loadCcDays(options: {
    apiKey: string;
    keyId: string;
    orgId: string | null;
    cycleStartMs: number;
    nowMs: number;
    forceToday: boolean;
}): Promise<Map<string, CcDayCredits>>;
