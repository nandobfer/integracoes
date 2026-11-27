import { GoDayValue } from '../go-logic.js';
import '../../subscription-usage/cycle-logic.js';
import '../../subscription-usage/types.js';
import '../go-constants.js';
import '../../subscription-usage/constants.js';
import '../go-schemas.js';
import 'zod';
import '../go-types.js';

/** Somente testes: zera a memória da série. */
declare function resetGoSeriesCacheForTests(): void;
/** Executa `run` em cada item com no máximo `limit` chamadas simultâneas, preservando a ordem dos resultados. */
declare function mapLimit<T, R>(items: readonly T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]>;
interface GoDaysRequest {
    apiKey: string;
    keyId: string;
    dates: readonly string[];
    allowances: ReadonlyMap<string, number | null>;
    nowMs: number;
    /** Relê hoje mesmo com cache (botão Atualizar). */
    forceToday?: boolean;
    signal?: AbortSignal;
}
/** Pontos percentuais de cada dia; dia cuja chamada falhou fica `null` (a série segue com os demais). */
declare function loadGoDays({ apiKey, keyId, dates, allowances, nowMs, forceToday, signal }: GoDaysRequest): Promise<Map<string, GoDayValue>>;
/** Gasto real (US$) do ciclo: `cost-by-day` do início até hoje, com o primeiro dia pró-rateado; `null` se falhar. */
declare function loadGoCycleCost({ apiKey, keyId, startMs, nowMs, force, signal }: {
    apiKey: string;
    keyId: string;
    startMs: number;
    nowMs: number;
    force?: boolean;
    signal?: AbortSignal;
}): Promise<number | null>;

export { type GoDaysRequest, loadGoCycleCost, loadGoDays, mapLimit, resetGoSeriesCacheForTests };
