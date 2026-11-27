import { CycleDayValue } from '../subscription-usage/cycle-logic.js';
export { DAY_MS, CycleChartInput as GoChartInput, UsageCycle as GoCycle, CycleForecast as GoForecast, addDaysKey, axisDateLabel, buildCycleChart as buildGoChart, cycleDayKeys, dateKeysBetween, dayFraction, dayStartMs, formatUsageDate as formatGoDate, formatUsageDateTime as formatGoDateTime, formatUsageFullDate as formatGoFullDate, formatUsagePercent as formatGoPercent, formatUsageUsd as formatGoUsd, cycleAxisTicks as goAxisTicks, cycleFor as goCycleFor, cycleForecast as goForecast, cycleYMax as goYMax, cycleYTicks as goYTicks, isUsageStale as isGoUsageStale, meterPercent, meterRatio, subUtcMonths, utcDateKey } from '../subscription-usage/cycle-logic.js';
import { GoMeterId } from './go-constants.js';
import { GoStatus } from './go-schemas.js';
import { GoKeyScopeDto } from './go-types.js';
import '../subscription-usage/types.js';
import '../subscription-usage/constants.js';
import 'zod';

type GoDayValue = CycleDayValue;
/** Pontos percentuais de um custo (micro-cents) num modelo com cota mensal em US$: `custo / cota × 100`. */
declare function costToPercent(costMicroCents: number, allowanceUsd: number): number;
interface GoModelCost {
    model: string;
    costMicroCents: number;
}
/** Pontos percentuais do dia: soma por modelo do custo sobre a cota do modelo. Modelo com custo e sem cota deixa o dia parcial. */
declare function dayPercentFromModels(items: readonly GoModelCost[], allowances: ReadonlyMap<string, number | null>): {
    percent: number;
    partial: boolean;
};
/**
 * Identidade estável de uma assinatura (OPE-180): ciclo (`startsAt`/`endsAt`, ao milissegundo) e os limites das
 * três janelas. Uso e resets ficam de fora: cada chave tem a própria leitura em memória, e duas chaves do mesmo
 * workspace lidas em instantes diferentes, com consumo no meio, continuam sendo a mesma assinatura.
 */
declare function goSubscriptionSignature(status: GoStatus): string;
/** Agrupa as leituras por assinatura, na ordem da primeira chave de cada uma. */
declare function groupGoSubscriptions<T extends {
    status: GoStatus;
}>(reads: readonly T[]): T[][];
/**
 * Uso de uma assinatura antes do início do próprio ciclo e dentro do ciclo de referência (OPE-180): soma dos % dos
 * dias da série entre `fromMs` (início da referência) e `toMs` (início do ciclo dela), pró-rateando as pontas. Dia
 * sem dados conta 0. Com `toMs <= fromMs` (mesmo ciclo), 0.
 */
declare function goPreCycleRatio(days: ReadonlyMap<string, GoDayValue> | null, fromMs: number, toMs: number): number;
/** Dias UTC de `[fromMs, toMs)` (vazio quando `toMs <= fromMs`); o intervalo é a distância entre dois inícios de ciclo. */
declare function goPreCycleDayKeys(fromMs: number, toMs: number): string[];
interface GoMeterSum {
    usedMicroCents: number;
    limitMicroCents: number;
    resetsAt: string | null;
}
/** Janelas somadas entre as assinaturas: uso e limite somados; o reset é o mais próximo (ignora os nulos). */
declare function sumGoMeters(statuses: readonly GoStatus[]): Record<GoMeterId, GoMeterSum>;
/**
 * Assinatura cujo ciclo rege o gráfico, a previsão e o "Renova em" (decisão do dono, OPE-180): a da renovação
 * mais próxima; empate pela maior cota mensal, depois a chave principal, depois o nome.
 */
declare function goReferenceIndex(subscriptions: readonly {
    status: GoStatus;
    primary: boolean;
    name: string;
}[]): number;
/**
 * Série diária somada (OPE-180): `Σ(% do dia × limite mensal) / Σ limites mensais` — o mesmo que `Σ custo / Σ cota`.
 * Assinatura sem dados no dia (ou sem série) conta 0 e marca o dia como incompleto; sem dados de nenhuma, o dia
 * fica `null`. Com uma só assinatura, devolve a série dela.
 */
declare function combineGoDays(series: readonly {
    days: ReadonlyMap<string, GoDayValue> | null;
    weight: number;
}[], dates: readonly string[]): Map<string, GoDayValue>;
/** Rótulo das chaves no cabeçalho do card: "Chave: X" com uma chave; "Chaves: 3 (2 assinaturas)" na soma. */
declare function goKeyLabel(scope: GoKeyScopeDto | null, keyName: string | null): string | null;
/** Chaves que leem a mesma assinatura (contadas uma vez), uma lista de nomes por assinatura. */
declare function goSharedKeyGroups(scope: GoKeyScopeDto | null): string[][];
/** Mensagem pt-BR para uma resposta de erro do Console. */
declare function goConsoleStatusMessage(status: number, body?: string): string;
declare const GO_CONSOLE_FORMAT_MESSAGE = "O Console do OpenCode Go respondeu num formato n\u00E3o reconhecido: a API interna pode ter mudado.";

export { GO_CONSOLE_FORMAT_MESSAGE, type GoDayValue, type GoMeterSum, type GoModelCost, combineGoDays, costToPercent, dayPercentFromModels, goConsoleStatusMessage, goKeyLabel, goPreCycleDayKeys, goPreCycleRatio, goReferenceIndex, goSharedKeyGroups, goSubscriptionSignature, groupGoSubscriptions, sumGoMeters };
