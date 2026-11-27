export interface UsageRange {
    usageFrom: string;
    usageTo: string;
}
/**
 * Período dos painéis de consumo, na URL (`usageFrom`/`usageTo`). Padrão **Último mês**, como no
 * JEV e no OpenCode; o filtro é compartilhado pelos cards de todos os provedores.
 */
export declare function useUsageRange(): {
    range: UsageRange;
    setRange: import("react").Dispatch<import("react").SetStateAction<UsageRange>>;
    defaults: UsageRange;
};
