import * as React from 'react';
import * as RechartsPrimitive from 'recharts';
import { TooltipValueType } from 'recharts';

/**
 * Gráficos do sistema: componente Chart do shadcn/ui (recharts), adaptado ao app — valores em
 * pt-BR, cores por variáveis CSS (paleta do tema, `--chart-1..6`), tooltip padronizado com título, linhas e rodapé.
 */
declare const THEMES: {
    readonly light: "";
    readonly dark: ".dark";
};
type TooltipNameType = number | string;
type ChartConfig = Record<string, {
    label?: React.ReactNode;
    icon?: React.ComponentType;
} & ({
    color?: string;
    theme?: never;
} | {
    color?: never;
    theme: Record<keyof typeof THEMES, string>;
})>;
declare function ChartContainer({ id, className, children, config, initialDimension, ...props }: React.ComponentProps<"div"> & {
    config: ChartConfig;
    children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"];
    initialDimension?: {
        width: number;
        height: number;
    };
}): React.JSX.Element;
declare const ChartStyle: ({ id, config }: {
    id: string;
    config: ChartConfig;
}) => React.JSX.Element | null;
declare const ChartTooltip: typeof RechartsPrimitive.Tooltip;
type TooltipItem = NonNullable<RechartsPrimitive.DefaultTooltipContentProps<TooltipValueType, TooltipNameType>["payload"]>[number];
declare function ChartTooltipContent({ active, payload, className, indicator, hideLabel, hideIndicator, label, labelFormatter, labelClassName, formatter, valueFormatter, footer, color, nameKey, labelKey, }: React.ComponentProps<typeof RechartsPrimitive.Tooltip> & React.ComponentProps<"div"> & {
    hideLabel?: boolean;
    hideIndicator?: boolean;
    indicator?: "line" | "dot" | "dashed";
    nameKey?: string;
    labelKey?: string;
    /** Formata só o valor (mantém a cor e o nome da série). Padrão: número em pt-BR. */
    valueFormatter?: (value: TooltipValueType, item: TooltipItem) => React.ReactNode;
    /** Linha extra no fim do tooltip (contexto: percentual, origem, o que significa). */
    footer?: (payload: readonly TooltipItem[]) => React.ReactNode;
} & Omit<RechartsPrimitive.DefaultTooltipContentProps<TooltipValueType, TooltipNameType>, "accessibilityLayer">): React.JSX.Element | null;
/** Moldura padrão dos tooltips dos gráficos (a mesma do `ChartTooltipContent`, para tooltips próprios). */
declare function ChartTooltipFrame({ className, children }: {
    className?: string;
    children: React.ReactNode;
}): React.JSX.Element;
/** Rodapé de contexto do tooltip (separado por uma linha). */
declare function ChartTooltipFooter({ children }: {
    children: React.ReactNode;
}): React.JSX.Element;
declare const ChartLegend: React.MemoExoticComponent<(outsideProps: RechartsPrimitive.LegendProps) => React.ReactPortal | null>;
declare function ChartLegendContent({ className, hideIcon, payload, verticalAlign, nameKey, }: React.ComponentProps<"div"> & {
    hideIcon?: boolean;
    nameKey?: string;
} & RechartsPrimitive.DefaultLegendContentProps): React.JSX.Element | null;

export { type ChartConfig, ChartContainer, ChartLegend, ChartLegendContent, ChartStyle, ChartTooltip, ChartTooltipContent, ChartTooltipFooter, ChartTooltipFrame };
