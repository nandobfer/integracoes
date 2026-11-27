import * as React from 'react';
import { a as CycleChartPointDto } from '../../../../../../types-DZhR78Dj.js';

/** Tooltip de um ponto: data (São Paulo) e, no trecho verde, uso do dia e acumulado; no amarelo, previsão do dia e acumulado previsto. */
declare function CycleChartTooltip({ active, label, points }: {
    active?: boolean;
    label?: unknown;
    points: readonly CycleChartPointDto[];
}): React.JSX.Element | null;

export { CycleChartTooltip };
