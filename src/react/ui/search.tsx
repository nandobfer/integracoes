"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Loader2, Search as SearchIcon, X } from "lucide-react"
import { cn } from "../lib/utils"
import { Label } from "./label"

export type SearchProps = Omit<React.ComponentProps<"input">, "size" | "value" | "defaultValue" | "onChange" | "type"> & {
    /** Nome da busca, como "Buscar pedidos". Fica escondido por padrão: a lupa e o texto de exemplo já explicam. */
    label?: string
    isLabelHidden?: boolean
    value?: string
    defaultValue?: string
    /** A cada tecla. */
    onValueChange?: (value: string) => void
    /** Quando buscar: ao apertar Enter, ao limpar e, com debounceMs, depois de uma pausa na digitação. */
    onSearch?: (value: string) => void
    /** Busca enquanto digita, depois desta pausa (ms). Sem ela, só no Enter. */
    debounceMs?: number
    isLoading?: boolean
    /** Resultado anunciado ao leitor de tela quando muda, como "12 pedidos encontrados". */
    resultsText?: string
    clearLabel?: string
    className?: string
}

/** Campo de busca: lupa, botão de limpar, Enter busca e Esc limpa. */
export function Search({
    label = "Buscar",
    isLabelHidden = true,
    value,
    defaultValue = "",
    onValueChange,
    onSearch,
    debounceMs,
    isLoading,
    resultsText,
    clearLabel = "Limpar busca",
    id,
    className,
    onKeyDown,
    ...props
}: SearchProps) {
    const autoId = useId()
    const inputId = id ?? autoId
    const inputRef = useRef<HTMLInputElement>(null)
    const [inner, setInner] = useState(defaultValue)
    const current = value ?? inner

    // Busca depois da pausa na digitação. O último onSearch fica numa ref para não reiniciar a espera a cada render.
    const onSearchRef = useRef(onSearch)
    useEffect(() => {
        onSearchRef.current = onSearch
    })
    const typed = useRef(false)
    useEffect(() => {
        if (debounceMs === undefined || !typed.current) return
        const timer = setTimeout(() => onSearchRef.current?.(current), debounceMs)
        return () => clearTimeout(timer)
    }, [current, debounceMs])

    const change = (next: string) => {
        if (value === undefined) setInner(next)
        onValueChange?.(next)
    }

    const clear = () => {
        typed.current = false
        change("")
        onSearch?.("")
        inputRef.current?.focus()
    }

    return (
        <div role="search" className={cn("flex flex-col gap-1", className)}>
            <Label htmlFor={inputId} className={cn(isLabelHidden && "sr-only")}>
                {label}
            </Label>
            <div className="flex h-9 w-full items-center gap-2 rounded-md border border-input bg-transparent pl-3 pr-1 shadow-sm transition-colors focus-within:ring-1 focus-within:ring-ring">
                <SearchIcon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <input
                    ref={inputRef}
                    id={inputId}
                    type="search"
                    value={current}
                    aria-busy={isLoading || undefined}
                    onChange={(event) => {
                        typed.current = true
                        change(event.target.value)
                    }}
                    onKeyDown={(event) => {
                        onKeyDown?.(event)
                        if (event.defaultPrevented) return
                        if (event.key === "Enter") {
                            event.preventDefault()
                            onSearch?.(current)
                        }
                        // Esc limpa só quando há texto; vazio, deixa o Esc seguir (fechar um diálogo, por exemplo).
                        if (event.key === "Escape" && current) {
                            event.preventDefault()
                            event.stopPropagation()
                            clear()
                        }
                    }}
                    className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm [&::-webkit-search-cancel-button]:appearance-none"
                    {...props}
                />
                {isLoading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" aria-hidden />}
                {current && !props.disabled && (
                    <button
                        type="button"
                        aria-label={clearLabel}
                        title={clearLabel}
                        onClick={clear}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                        <X className="h-4 w-4" aria-hidden />
                    </button>
                )}
            </div>
            <p aria-live="polite" className="sr-only">
                {resultsText}
            </p>
        </div>
    )
}
