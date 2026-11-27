import type { UsageKeyOption } from "../usage-key-filter";
import type { UsageRange } from "../hooks/useUsageRange";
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
export declare function UsageFiltersBar({ range, onRangeChange, keyFilter }: UsageFiltersBarProps): import("react").JSX.Element;
export {};
