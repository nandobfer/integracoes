import { type GoDayValue } from "../go-logic";
/** Somente testes: zera a memória da série. */
export declare function resetGoSeriesCacheForTests(): void;
/** Executa `run` em cada item com no máximo `limit` chamadas simultâneas, preservando a ordem dos resultados. */
export declare function mapLimit<T, R>(items: readonly T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]>;
export interface GoDaysRequest {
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
export declare function loadGoDays({ apiKey, keyId, dates, allowances, nowMs, forceToday, signal }: GoDaysRequest): Promise<Map<string, GoDayValue>>;
/** Gasto real (US$) do ciclo: `cost-by-day` do início até hoje, com o primeiro dia pró-rateado; `null` se falhar. */
export declare function loadGoCycleCost({ apiKey, keyId, startMs, nowMs, force, signal }: {
    apiKey: string;
    keyId: string;
    startMs: number;
    nowMs: number;
    force?: boolean;
    signal?: AbortSignal;
}): Promise<number | null>;
