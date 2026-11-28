import type { ReactNode } from "react"
import { Filter } from "lucide-react"
import { Card } from "../ui/card"

interface FilterCardProps {
    total?: number
    children: ReactNode
    /** Atributos do app no cartão (ex.: destaque dos guias, `slots.targetProps`). */
    targetProps?: Record<string, string | undefined>
}

/** Cartão "Filtros" das listas: título com o contador de registros à direita. */
export function FilterCard({ total, children, targetProps }: FilterCardProps) {
    return (
        <Card className="flex flex-col gap-3 p-4" {...targetProps}>
            <div className="flex items-center justify-between gap-4">
                <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Filter className="h-4 w-4 text-primary" aria-hidden />
                    Filtros
                </h2>
                {total !== undefined && total > 0 && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-primary">
                        {total.toLocaleString("pt-BR")} {total === 1 ? "REGISTRO" : "REGISTROS"}
                    </span>
                )}
            </div>
            {children}
        </Card>
    )
}
