import * as React from 'react';
import { U as UsageKeyOption } from '../../../../../../usage-key-filter-BeOmL4m_.js';

/** Período + chave lado a lado nos painéis de consumo com chaveiro. */
declare const USAGE_FILTERS_GRID = "grid gap-3 md:grid-cols-2";
/** Seletor do filtro "Chave de API" dos painéis de consumo (fundo do card, como os demais filtros). */
declare function UsageKeySelect({ value, options, onChange }: {
    value: string;
    options: UsageKeyOption[];
    onChange: (value: string) => void;
}): React.JSX.Element;

export { USAGE_FILTERS_GRID, UsageKeySelect };
