"use client"

import Link from "next/link.js"
import { motion } from "framer-motion"
import { ArrowRight, BrainCircuit } from "lucide-react"
import { Button } from "../../../../../react/ui/button"
import { useIntegrationsRegistry } from "../../../../../react/provider"
import { AI_PROVIDERS_HUB_ID } from "../../../constants"

/** Atalho do hub "Agentes" para "Provedores de IA" (provedores, chaves, modelos e consumo; OPE-230). */
export function AiProvidersShortcut() {
    const registry = useIntegrationsRegistry()
    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 sm:flex-row sm:items-center"
            data-testid="ai-providers-shortcut"
        >
            <BrainCircuit className="hidden h-5 w-5 shrink-0 text-primary sm:block" aria-hidden />
            <p className="min-w-0 flex-1 text-sm text-muted-foreground">
                Cada agente escolhe o provedor, o modelo e as reservas. Os provedores, as chaves de API e o consumo ficam em <span className="font-medium text-foreground">Provedores de IA</span>.
            </p>
            <Button asChild size="sm" variant="outline" className="shrink-0 gap-1.5">
                <Link href={registry.path(AI_PROVIDERS_HUB_ID)}>
                    Abrir Provedores de IA
                    <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
            </Button>
        </motion.div>
    )
}
