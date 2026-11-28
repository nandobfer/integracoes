"use client"

import { useEffect, useState, type ReactNode } from "react"
import { X } from "lucide-react"
import { Button } from "../ui/button"
import { Search } from "../ui/search"
import { FilterCard } from "./FilterCard"
import { FilterGroup } from "./FilterGroup"

export const SEARCH_DEBOUNCE_MS = 500

export interface ListFiltersProps {
    /** Total de registros exibido no cabeçalho do cartão. */
    total?: number
    /** Busca compartilhada (omitir para páginas sem busca). */
    search?: {
        value: string
        onChange: (value: string) => void
        placeholder: string
        label?: string
        /** Largura da busca na linha (padrão `min-w-[200px] flex-[2]`). */
        className?: string
    }
    /** Zera a busca e os filtros da página. */
    onClear: () => void
    /** Filtros próprios da página, cada um num `FilterGroup` (ex.: `className="flex-1 min-w-[180px]"`). */
    children?: ReactNode
    /** Segunda linha de `FilterGroup`s (telas com muitos filtros). */
    secondary?: ReactNode
    /** Bloco livre abaixo das linhas de filtro. */
    extra?: ReactNode
    /** Atributos do app no cartão (ex.: destaque dos guias). */
    targetProps?: Record<string, string | undefined>
}

/**
 * Filtros das listas: cartão "Filtros" com `FilterGroup`s em linha. A busca ocupa o espaço disponível (`flex-[2]`), os
 * filtros da página dividem o resto (`flex-1`) e o botão Limpar fecha a linha. As linhas sempre quebram: o filtro que
 * não cabe desce para a linha de baixo; no celular, um filtro por linha. O estado vive na URL (`useUrlFilters`) na
 * página que o usa.
 */
export function ListFilters({ total, search, onClear, children, secondary, extra, targetProps }: ListFiltersProps) {
    const [localSearch, setLocalSearch] = useState(search?.value ?? "")
    const externalSearch = search?.value ?? ""
    const onSearchChange = search?.onChange

    // Acompanha mudanças externas (ex.: voltar no navegador, Limpar).
    const [lastExternal, setLastExternal] = useState(externalSearch)
    if (lastExternal !== externalSearch) {
        setLastExternal(externalSearch)
        setLocalSearch(externalSearch)
    }

    useEffect(() => {
        if (!onSearchChange || localSearch === externalSearch) return
        const timer = setTimeout(() => onSearchChange(localSearch), SEARCH_DEBOUNCE_MS)
        return () => clearTimeout(timer)
    }, [localSearch, externalSearch, onSearchChange])

    return (
        <FilterCard total={total} targetProps={targetProps}>
            <div className="flex w-full flex-wrap items-end gap-3">
                {search && (
                    <FilterGroup label={search.label ?? "Busca"} className={search.className ?? "min-w-[200px] flex-[2]"}>
                        <Search label={search.label ?? "Busca"} placeholder={search.placeholder} value={localSearch} onValueChange={setLocalSearch} />
                    </FilterGroup>
                )}

                {children}

                <div className="shrink-0 max-md:ml-auto">
                    <Button
                        variant="outline"
                        aria-label="Limpar filtros"
                        onClick={() => {
                            setLocalSearch("")
                            onClear()
                        }}
                    >
                        <X aria-hidden />
                        Limpar
                    </Button>
                </div>
            </div>
            {secondary && <div className="flex w-full flex-wrap items-end gap-3">{secondary}</div>}
            {extra}
        </FilterCard>
    )
}
