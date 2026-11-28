"use client"

import type { Dispatch, SetStateAction } from "react"
import { FilterGroup } from "../list/FilterGroup"
import { ListFilters } from "../list/ListFilters"
import { useTargetProps } from "../provider"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"
import {
    INTEGRATION_CONFIG_OPTIONS,
    INTEGRATION_ORIGIN_OPTIONS,
    INTEGRATION_STATUS_OPTIONS,
    type IntegrationListFilterValues as Filters,
} from "./integration-filters"

interface IntegrationListFiltersProps {
    filters: Filters
    setFilters: Dispatch<SetStateAction<Filters>>
    onClear: () => void
    /** Integrações visíveis depois do filtro. */
    total: number
}

function FilterSelect<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: ReadonlyArray<{ value: T; label: string }>; onChange: (value: T) => void }) {
    return (
        <FilterGroup label={label} className="min-w-[180px] flex-1">
            <Select value={value} onValueChange={(next) => onChange(next as T)}>
                <SelectTrigger aria-label={label}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </FilterGroup>
    )
}

/** Filtros da lista de integrações: busca, origem, situação da conexão e configuração. */
export function IntegrationListFilters({ filters, setFilters, onClear, total }: IntegrationListFiltersProps) {
    const targetProps = useTargetProps("integrations.filters")
    return (
        <ListFilters
            total={total}
            targetProps={targetProps}
            search={{ value: filters.busca, onChange: (busca) => setFilters((current) => ({ ...current, busca })), placeholder: "Buscar por nome ou descrição" }}
            onClear={onClear}
        >
            <FilterSelect label="Origem" value={filters.origem} options={INTEGRATION_ORIGIN_OPTIONS} onChange={(origem) => setFilters((current) => ({ ...current, origem }))} />
            <FilterSelect label="Situação" value={filters.situacao} options={INTEGRATION_STATUS_OPTIONS} onChange={(situacao) => setFilters((current) => ({ ...current, situacao }))} />
            <FilterSelect label="Configuração" value={filters.config} options={INTEGRATION_CONFIG_OPTIONS} onChange={(config) => setFilters((current) => ({ ...current, config }))} />
        </ListFilters>
    )
}
