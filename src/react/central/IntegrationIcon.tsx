"use client"

import { cn } from "../lib/utils"
import { useIntegrationIcons } from "../provider"

const IMAGE_SOURCE = /^(https?:\/\/|\/|data:image\/)/

/**
 * Ícone declarado pela integração (`IntegrationDefinition.icon`): o componente registrado no provider com esse nome
 * ou a imagem da URL. Sem ícone (ou nome não registrado), não renderiza nada.
 */
export function IntegrationIcon({ icon, className }: { icon: string | undefined; className?: string }) {
    const icons = useIntegrationIcons()
    if (!icon) return null
    const Icon = icons[icon]
    if (Icon) return <Icon className={cn("h-4 w-4 shrink-0 text-muted-foreground", className)} aria-hidden />
    if (IMAGE_SOURCE.test(icon)) {
        // Ícone externo de tamanho fixo: a biblioteca não depende do next/image.
        return <img src={icon} alt="" aria-hidden className={cn("h-4 w-4 shrink-0 rounded-sm object-contain", className)} />
    }
    return null
}
