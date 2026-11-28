import type { Dispatch, SetStateAction } from "react";
import { type IntegrationListFilterValues as Filters } from "./integration-filters";
interface IntegrationListFiltersProps {
    filters: Filters;
    setFilters: Dispatch<SetStateAction<Filters>>;
    onClear: () => void;
    /** Integrações visíveis depois do filtro. */
    total: number;
}
/** Filtros da lista de integrações: busca, origem, situação da conexão e configuração. */
export declare function IntegrationListFilters({ filters, setFilters, onClear, total }: IntegrationListFiltersProps): import("react").JSX.Element;
export {};
