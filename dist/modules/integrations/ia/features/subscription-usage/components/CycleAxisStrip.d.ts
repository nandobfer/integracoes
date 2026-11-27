import * as React from 'react';

/**
 * Faixa de datas sob o gráfico, no desenho do Console: barra arredondada com borda na largura da área do
 * gráfico e as marcas em caixa alta ("5 NOV"); a data do cruzamento com o teto vem em amarelo e negrito.
 * Renderizada dentro do `ComposedChart` (lê a área e a escala do eixo X do recharts).
 */
declare function CycleAxisStrip({ ticks }: {
    ticks: readonly {
        t: number;
        highlight: boolean;
    }[];
}): React.JSX.Element | null;

export { CycleAxisStrip };
