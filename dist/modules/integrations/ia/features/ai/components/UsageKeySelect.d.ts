import type { UsageKeyOption } from "../usage-key-filter";
/** Período + chave lado a lado nos painéis de consumo com chaveiro. */
export declare const USAGE_FILTERS_GRID = "grid gap-3 md:grid-cols-2";
/** Seletor do filtro "Chave de API" dos painéis de consumo (fundo do card, como os demais filtros). */
export declare function UsageKeySelect({ value, options, onChange }: {
    value: string;
    options: UsageKeyOption[];
    onChange: (value: string) => void;
}): import("react").JSX.Element;
