import * as React from 'react';
import { C as CycleChartDto } from '../../../../../../types-DZhR78Dj.js';
import { C as CcKeyScopeDto } from '../../../../../../types-OES_jGq2.js';

/**
 * Avisos discretos de cobertura do ciclo do Command Code: dias sem dados (contam 0), dias com leitura inconsistente
 * (consumo entre duas leituras), dias sem dados de alguma conta, chaves da mesma conta e de qual chave é o ciclo.
 */
declare function CcCoverageNotes({ chart, scope }: {
    chart: CycleChartDto | null;
    scope: CcKeyScopeDto | null;
}): React.JSX.Element | null;

export { CcCoverageNotes };
