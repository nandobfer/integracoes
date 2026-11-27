import * as React from 'react';
import { G as GoChartDto, a as GoKeyScopeDto } from '../../../../../../../go-types-CQ_27mpp.js';
import '../../../../../../../types-DZhR78Dj.js';

/**
 * Avisos discretos de cobertura do ciclo exibido: dias sem dados (contam 0 no acumulado), dias parciais e, na soma
 * de várias chaves (OPE-180), dias em que alguma assinatura ficou sem dados, chaves que leem a mesma assinatura e
 * de qual chave é o ciclo quando as assinaturas têm ciclos diferentes.
 */
declare function GoCoverageNotes({ chart, scope }: {
    chart: GoChartDto;
    scope?: GoKeyScopeDto | null;
}): React.JSX.Element | null;

export { GoCoverageNotes };
