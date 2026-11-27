import * as React from 'react';
import { U as UsageKeyOption } from '../../../../../../usage-key-filter-BeOmL4m_.js';
import { UsageRange } from '../hooks/useUsageRange.js';

interface UsageFiltersBarProps {
    range: UsageRange;
    onRangeChange: (next: UsageRange) => void;
    /** Filtro "Chave de API" (provedores com chaveiro); `null` mostra só o período. */
    keyFilter: {
        value: string;
        options: UsageKeyOption[];
        setValue: (value: string) => void;
    } | null;
}
/** Filtros dos painéis de consumo: período (padrão Último mês) e, com chaveiro, a chave de API — ambos na URL. */
declare function UsageFiltersBar({ range, onRangeChange, keyFilter }: UsageFiltersBarProps): React.JSX.Element;

export { UsageFiltersBar };
