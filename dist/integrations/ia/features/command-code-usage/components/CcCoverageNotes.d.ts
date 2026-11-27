import type { CycleChartDto } from "../../subscription-usage/types";
import type { CcKeyScopeDto } from "../types";
/**
 * Avisos discretos de cobertura do ciclo do Command Code: dias sem dados (contam 0), dias com leitura inconsistente
 * (consumo entre duas leituras), dias sem dados de alguma conta, chaves da mesma conta e de qual chave é o ciclo.
 */
export declare function CcCoverageNotes({ chart, scope }: {
    chart: CycleChartDto | null;
    scope: CcKeyScopeDto | null;
}): import("react").JSX.Element | null;
