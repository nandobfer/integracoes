/**
 * Tabela oculta com os mesmos números do gráfico (acessibilidade e testes). Fica num contêiner
 * `sr-only` com o nome no `aria-label` (nunca `<caption>`, que o navegador desenha fora da tabela).
 */
export interface ChartTableColumn {
    key: string;
    label: string;
}
export declare function ChartDataTable({ label, columns, rows, }: {
    label: string;
    columns: readonly ChartTableColumn[];
    rows: readonly object[];
}): import("react").JSX.Element;
