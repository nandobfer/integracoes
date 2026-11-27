import { CycleDayValue } from '../subscription-usage/cycle-logic.js';
import { UsageMeterDto } from '../subscription-usage/types.js';
import { CcMeterId } from './constants.js';
import { CcCredits, CcWhoami } from './schemas.js';
import { CcKeyScopeDto } from './types.js';
import 'zod';

/**
 * Regras da assinatura Command Code (OPE-190), módulo PURO. A API da CLI informa as janelas de 5h e semanal
 * (`used`/`cap`), os créditos mensais RESTANTES e os totais desde um instante (`usage/summary?since=`). O mensal e a
 * série diária são derivados: pool do ciclo = usado no ciclo + restante; uso de um dia = `since(início do dia)` −
 * `since(início do dia seguinte)`.
 */
/** Identidade da conta para não somar duas vezes as chaves da mesma conta: a organização ou, sem ela, o usuário. */
declare function ccAccountKey(whoami: CcWhoami): string | null;
/** Agrupa as leituras por conta, na ordem da primeira chave de cada uma; sem identidade, cada chave fica sozinha. */
declare function groupCcAccounts<T extends {
    account: string | null;
}>(reads: readonly T[]): T[][];
/** O plano tem janelas de uso (GOAT, Pro, Max, Team); o Provider (pago por uso) não tem. */
declare function hasCcWindows(credits: CcCredits): boolean;
/** Pool mensal do ciclo: usado no ciclo + restante. `null` sem o usado (campo ausente) ou com pool vazio. */
declare function ccMonthPool(usedCycle: number | null | undefined, remaining: number): {
    used: number;
    pool: number;
} | null;
interface CcAccountMeters {
    credits: CcCredits;
    month: {
        used: number;
        pool: number;
    } | null;
}
/**
 * Medidores somados entre as contas: 5h e Semanal por `Σ used / Σ cap` (o reset é o mais próximo) e Mensal por
 * `Σ usado / Σ pool`. Janela que nenhuma conta tem não aparece; Mensal só quando todas as contas têm o pool.
 */
declare function sumCcMeters(accounts: readonly CcAccountMeters[]): UsageMeterDto<CcMeterId>[];
/** Créditos extras restantes (comprados + gratuitos) somados; `null` sem nenhum. */
declare function ccExtraCredits(accounts: readonly CcCredits[]): number | null;
/**
 * Limites da série do ciclo: o início do ciclo e o início de cada dia UTC seguinte até hoje (inclusive). Cada
 * limite vira um `summary?since=`; o dia `i` é a diferença entre o limite dele e o do dia seguinte.
 */
declare function ccSeriesBoundaries(cycleStartMs: number, nowMs: number): {
    date: string;
    sinceMs: number;
}[];
interface CcDayCredits {
    /** Créditos do pool mensal usados no dia (no primeiro dia, só a parte do ciclo); `null` sem dados. */
    credits: number | null;
    /** Diferença negativa entre duas leituras (consumo no meio): contou 0. */
    partial: boolean;
}
/**
 * Créditos de cada dia pelos totais acumulados desde cada limite (`totals[i]` = `since(limite i)`, de agora para
 * trás): dia `i` = `totals[i] − totals[i+1]`; o último (hoje) = `totals[n−1]`. Falta de um dos dois → sem dados.
 */
declare function ccDailyCredits(boundaries: readonly {
    date: string;
}[], totals: readonly (number | null)[]): Map<string, CcDayCredits>;
/**
 * Série diária em pontos percentuais do pool mensal somado: `Σ créditos do dia / Σ pools × 100`. O gráfico
 * pró-rateia o primeiro dia do ciclo pela fração que cai nele; como a API já mediu só essa fração, o valor do
 * primeiro dia é dividido por ela (o gráfico devolve o medido). Conta sem dados no dia conta 0 e marca o dia como
 * incompleto; sem dados de nenhuma, o dia fica sem dados.
 */
declare function combineCcDays(series: readonly {
    days: ReadonlyMap<string, CcDayCredits> | null;
    pool: number;
}[], dates: readonly string[], cycleStartMs: number): Map<string, CycleDayValue>;
/** Conta cujo ciclo rege o gráfico, a previsão e o "Renova em": a da renovação mais próxima; empate pelo maior pool, depois a principal, depois o nome. */
declare function ccReferenceIndex(accounts: readonly {
    endMs: number;
    pool: number;
    primary: boolean;
    name: string;
}[]): number;
/** Rótulo das chaves no subtítulo: "Chave: X" com uma chave; "Chaves: 3 (2 contas)" na soma. */
declare function ccKeyLabel(scope: CcKeyScopeDto | null, keyName: string | null): string | null;
/** Mensagem pt-BR para uma resposta de erro da API da CLI (`unavailable` = endpoint que sumiu). */
declare function ccAlphaStatusMessage(status: number): {
    message: string;
    unavailable: boolean;
};
/** Formato não reconhecido: cita só os campos, nunca valores. */
declare function ccFormatMessage(endpoint: string, fields: readonly string[]): string;

export { type CcAccountMeters, type CcDayCredits, ccAccountKey, ccAlphaStatusMessage, ccDailyCredits, ccExtraCredits, ccFormatMessage, ccKeyLabel, ccMonthPool, ccReferenceIndex, ccSeriesBoundaries, combineCcDays, groupCcAccounts, hasCcWindows, sumCcMeters };
