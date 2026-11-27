import * as React from 'react';
import { C as CycleChartDto } from '../../../../../../types-DZhR78Dj.js';

/**
 * Gráfico de um ciclo da assinatura (OpenCode Go e Command Code) no desenho do Console do OpenCode Go: eixo de 0%
 * até o maior valor com folga (`cycleYMax`) e grade apagada em passo adaptativo (50, 100, 200, 500…, no máximo 6 marcas, com o 100% enquanto
 * não encavala com o 0% e o topo como última marca, `cycleYTicks`), teto de 100% pontilhado e destacado, uso acumulado
 * em verde (área com gradiente) até o círculo de hoje,
 * previsão em reta amarela com hachura até a renovação, círculos vazados no cruzamento e no fim (com o %
 * previsto), verticais tracejadas em hoje e no cruzamento e a faixa de datas com a data do cruzamento destacada.
 */
declare function CycleUsageChart({ chart, dailyAverage, subject }: {
    chart: CycleChartDto;
    dailyAverage: number | null; /** Nome da assinatura no rótulo acessível ("OpenCode Go", "Command Code"). */
    subject: string;
}): React.JSX.Element;

export { CycleUsageChart };
