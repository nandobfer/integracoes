/**
 * Cores e traços do gráfico da assinatura (desenho do Console do OpenCode Go, usado também pelo Command Code). No SVG só entram cores prontas:
 * as variáveis com prefixo do tema (`--color-*`, ex.: `hsl(var(--muted-foreground))`) ou as de gráfico
 * (`--chart-*`). As variáveis base (`--foreground`, `--muted-foreground`, `--border`, `--card`) guardam só os
 * números do HSL: num `fill`/`stroke` viram cor inválida (texto preto, traço que some).
 */
export declare const CHART_USAGE_COLOR: "var(--chart-positive-1)";
export declare const CHART_FORECAST_COLOR: "var(--chart-negative-3)";
/** Teto mensal (100%): pontilhado, mais claro e mais grosso que a grade, para destacar. */
export declare const CHART_CEILING_COLOR = "var(--color-foreground)";
export declare const CHART_CEILING_OPACITY = 0.7;
export declare const CHART_CEILING_DASH = "2 4";
export declare const CHART_GRID_COLOR = "var(--color-border)";
export declare const CHART_GRID_OPACITY = 0.5;
export declare const CHART_MUTED_COLOR = "var(--color-muted-foreground)";
/** Miolo dos círculos vazados (a cor do card). */
export declare const CHART_CARD_COLOR = "var(--color-card)";
