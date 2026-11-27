/**
 * Cores e traços do gráfico da assinatura (desenho do Console do OpenCode Go, usado também pelo Command Code). No SVG só entram cores prontas:
 * as variáveis com prefixo do tema (`--color-*`, ex.: `hsl(var(--muted-foreground))`) ou as de gráfico
 * (`--chart-*`). As variáveis base (`--foreground`, `--muted-foreground`, `--border`, `--card`) guardam só os
 * números do HSL: num `fill`/`stroke` viram cor inválida (texto preto, traço que some).
 */
declare const CHART_USAGE_COLOR: "var(--chart-positive-1)";
declare const CHART_FORECAST_COLOR: "var(--chart-negative-3)";
/** Teto mensal (100%): pontilhado, mais claro e mais grosso que a grade, para destacar. */
declare const CHART_CEILING_COLOR = "var(--color-foreground)";
declare const CHART_CEILING_OPACITY = 0.7;
declare const CHART_CEILING_DASH = "2 4";
declare const CHART_GRID_COLOR = "var(--color-border)";
declare const CHART_GRID_OPACITY = 0.5;
declare const CHART_MUTED_COLOR = "var(--color-muted-foreground)";
/** Miolo dos círculos vazados (a cor do card). */
declare const CHART_CARD_COLOR = "var(--color-card)";

export { CHART_CARD_COLOR, CHART_CEILING_COLOR, CHART_CEILING_DASH, CHART_CEILING_OPACITY, CHART_FORECAST_COLOR, CHART_GRID_COLOR, CHART_GRID_OPACITY, CHART_MUTED_COLOR, CHART_USAGE_COLOR };
