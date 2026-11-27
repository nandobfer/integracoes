import { type ProviderUsageRow, type ProviderUsageTotals } from "../provider-usage";
/** Uma linha de consumo: um recurso (origem ou feature de IA) no período consultado. */
export type UsageBreakdownRow = ProviderUsageRow;
export type UsageBreakdownTotals = ProviderUsageTotals;
interface UsageBreakdownTableProps {
    firstColumnLabel: string;
    rows: UsageBreakdownRow[];
    total: UsageBreakdownTotals;
    /** Provedores que não informam custo escondem a coluna (só tokens são medidos). */
    showCost?: boolean;
}
/**
 * Tabela de consumo segmentada por recurso, usada pelos painéis do OpenCode (origem), do JEV e
 * dos provedores diretos (feature de IA ou agente). Métricas desconhecidas aparecem como `—`,
 * nunca como zero; os tokens são abreviados com o número completo no `title`.
 */
export declare function UsageBreakdownTable({ firstColumnLabel, rows, total, showCost }: UsageBreakdownTableProps): import("react").JSX.Element;
export {};
