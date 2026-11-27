import { CcDayCredits } from '../logic.js';
import '../../subscription-usage/cycle-logic.js';
import '../../subscription-usage/types.js';
import '../constants.js';
import '../schemas.js';
import 'zod';
import '../types.js';

/** Somente testes: zera a memória da série. */
declare function resetCcSeriesCacheForTests(): void;
/** Executa com no máximo `limit` tarefas ao mesmo tempo, preservando a ordem. */
declare function mapLimit<T, R>(items: readonly T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]>;
/**
 * Créditos do pool mensal por dia do ciclo que começa em `cycleStartMs`. `forceToday` relê o dia de hoje (botão
 * Atualizar). Só os limites dos dias que faltam na memória são consultados.
 */
declare function loadCcDays(options: {
    apiKey: string;
    keyId: string;
    orgId: string | null;
    cycleStartMs: number;
    nowMs: number;
    forceToday: boolean;
}): Promise<Map<string, CcDayCredits>>;

export { loadCcDays, mapLimit, resetCcSeriesCacheForTests };
