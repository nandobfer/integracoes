import * as React from 'react';

/**
 * Tabela oculta com os mesmos números do gráfico (acessibilidade e testes). Fica num contêiner
 * `sr-only` com o nome no `aria-label` (nunca `<caption>`, que o navegador desenha fora da tabela).
 */
interface ChartTableColumn {
    key: string;
    label: string;
}
declare function ChartDataTable({ label, columns, rows, }: {
    label: string;
    columns: readonly ChartTableColumn[];
    rows: readonly object[];
}): React.JSX.Element;

export { ChartDataTable, type ChartTableColumn };
