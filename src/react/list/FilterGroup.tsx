import { ReactNode } from "react"
import { Label } from "../ui/label"
import { cn } from "../lib/utils"

interface FilterGroupProps {
    label: string
    children: ReactNode
    className?: string
}

export function FilterGroup({ label, children, className }: FilterGroupProps) {
    return (
        // No celular (< 768 px), um filtro por linha, na largura da tela (a largura mínima do desktop não vale).
        <div className={cn("flex flex-col gap-2", className, "max-md:min-w-0 max-md:basis-full")}>
            <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</Label>
            {children}
        </div>
    )
}
