import { type CycleDayValue } from "../subscription-usage/cycle-logic";
import { type GoMeterId } from "./go-constants";
import type { GoStatus } from "./go-schemas";
import type { GoKeyScopeDto } from "./go-types";
/**
 * Regras da assinatura OpenCode Go (OPE-167), módulo PURO: série diária em pontos percentuais pela cota de cada
 * modelo, soma de assinaturas e mensagens do Console. Percentual do medidor, previsão, ciclos e o desenho do
 * gráfico ficam no módulo compartilhado `subscription-usage/cycle-logic` (OPE-190), reexportados aqui com os
 * nomes antigos. Dias são baldes UTC (`YYYY-MM-DD`), como a API do Console devolve.
 */
export { DAY_MS, utcDateKey, dayStartMs, addDaysKey, dateKeysBetween, dayFraction, meterRatio, meterPercent, subUtcMonths, cycleDayKeys, axisDateLabel, cycleForecast as goForecast, cycleFor as goCycleFor, cycleYMax as goYMax, cycleYTicks as goYTicks, buildCycleChart as buildGoChart, formatUsageDateTime as formatGoDateTime, formatUsageDate as formatGoDate, formatUsageFullDate as formatGoFullDate, cycleAxisTicks as goAxisTicks, formatUsagePercent as formatGoPercent, formatUsageUsd as formatGoUsd, isUsageStale as isGoUsageStale, } from "../subscription-usage/cycle-logic";
export type { CycleForecast as GoForecast, UsageCycle as GoCycle, CycleChartInput as GoChartInput } from "../subscription-usage/cycle-logic";
export type GoDayValue = CycleDayValue;
/** Pontos percentuais de um custo (micro-cents) num modelo com cota mensal em US$: `custo / cota × 100`. */
export declare function costToPercent(costMicroCents: number, allowanceUsd: number): number;
export interface GoModelCost {
    model: string;
    costMicroCents: number;
}
/** Pontos percentuais do dia: soma por modelo do custo sobre a cota do modelo. Modelo com custo e sem cota deixa o dia parcial. */
export declare function dayPercentFromModels(items: readonly GoModelCost[], allowances: ReadonlyMap<string, number | null>): {
    percent: number;
    partial: boolean;
};
/**
 * Identidade estável de uma assinatura (OPE-180): ciclo (`startsAt`/`endsAt`, ao milissegundo) e os limites das
 * três janelas. Uso e resets ficam de fora: cada chave tem a própria leitura em memória, e duas chaves do mesmo
 * workspace lidas em instantes diferentes, com consumo no meio, continuam sendo a mesma assinatura.
 */
export declare function goSubscriptionSignature(status: GoStatus): string;
/** Agrupa as leituras por assinatura, na ordem da primeira chave de cada uma. */
export declare function groupGoSubscriptions<T extends {
    status: GoStatus;
}>(reads: readonly T[]): T[][];
/**
 * Uso de uma assinatura antes do início do próprio ciclo e dentro do ciclo de referência (OPE-180): soma dos % dos
 * dias da série entre `fromMs` (início da referência) e `toMs` (início do ciclo dela), pró-rateando as pontas. Dia
 * sem dados conta 0. Com `toMs <= fromMs` (mesmo ciclo), 0.
 */
export declare function goPreCycleRatio(days: ReadonlyMap<string, GoDayValue> | null, fromMs: number, toMs: number): number;
/** Dias UTC de `[fromMs, toMs)` (vazio quando `toMs <= fromMs`); o intervalo é a distância entre dois inícios de ciclo. */
export declare function goPreCycleDayKeys(fromMs: number, toMs: number): string[];
export interface GoMeterSum {
    usedMicroCents: number;
    limitMicroCents: number;
    resetsAt: string | null;
}
/** Janelas somadas entre as assinaturas: uso e limite somados; o reset é o mais próximo (ignora os nulos). */
export declare function sumGoMeters(statuses: readonly GoStatus[]): Record<GoMeterId, GoMeterSum>;
/**
 * Assinatura cujo ciclo rege o gráfico, a previsão e o "Renova em" (decisão do dono, OPE-180): a da renovação
 * mais próxima; empate pela maior cota mensal, depois a chave principal, depois o nome.
 */
export declare function goReferenceIndex(subscriptions: readonly {
    status: GoStatus;
    primary: boolean;
    name: string;
}[]): number;
/**
 * Série diária somada (OPE-180): `Σ(% do dia × limite mensal) / Σ limites mensais` — o mesmo que `Σ custo / Σ cota`.
 * Assinatura sem dados no dia (ou sem série) conta 0 e marca o dia como incompleto; sem dados de nenhuma, o dia
 * fica `null`. Com uma só assinatura, devolve a série dela.
 */
export declare function combineGoDays(series: readonly {
    days: ReadonlyMap<string, GoDayValue> | null;
    weight: number;
}[], dates: readonly string[]): Map<string, GoDayValue>;
/** Rótulo das chaves no cabeçalho do card: "Chave: X" com uma chave; "Chaves: 3 (2 assinaturas)" na soma. */
export declare function goKeyLabel(scope: GoKeyScopeDto | null, keyName: string | null): string | null;
/** Chaves que leem a mesma assinatura (contadas uma vez), uma lista de nomes por assinatura. */
export declare function goSharedKeyGroups(scope: GoKeyScopeDto | null): string[][];
/** Mensagem pt-BR para uma resposta de erro do Console. */
export declare function goConsoleStatusMessage(status: number, body?: string): string;
export declare const GO_CONSOLE_FORMAT_MESSAGE = "O Console do OpenCode Go respondeu num formato n\u00E3o reconhecido: a API interna pode ter mudado.";
