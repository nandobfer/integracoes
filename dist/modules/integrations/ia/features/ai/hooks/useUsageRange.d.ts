import * as React from 'react';

interface UsageRange {
    usageFrom: string;
    usageTo: string;
}
/**
 * Período dos painéis de consumo, na URL (`usageFrom`/`usageTo`). Padrão **Último mês**, como no
 * JEV e no OpenCode; o filtro é compartilhado pelos cards de todos os provedores.
 */
declare function useUsageRange(): {
    range: UsageRange;
    setRange: React.Dispatch<React.SetStateAction<UsageRange>>;
    defaults: UsageRange;
};

export { type UsageRange, useUsageRange };
