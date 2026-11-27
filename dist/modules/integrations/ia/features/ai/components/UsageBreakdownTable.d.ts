import * as React from 'react';
import { P as ProviderUsageRow, b as ProviderUsageTotals } from '../../../../../../provider-usage-BpU20hmy.js';
import 'zod';

/** Uma linha de consumo: um recurso (origem ou feature de IA) no período consultado. */
type UsageBreakdownRow = ProviderUsageRow;
type UsageBreakdownTotals = ProviderUsageTotals;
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
declare function UsageBreakdownTable({ firstColumnLabel, rows, total, showCost }: UsageBreakdownTableProps): React.JSX.Element;

export { type UsageBreakdownRow, UsageBreakdownTable, type UsageBreakdownTotals };
