"use client"

import { useState } from "react"
import Link from "next/link.js"
import { motion } from "framer-motion"
import { ChevronRight, Plus } from "lucide-react"
import { Button } from "../../../../../react/ui/button"
import { Badge } from "../../../../../react/ui/badge"
import { Card, CardContent, CardDescription, CardHeaderWithActions, CardTitle } from "../../../../../react/ui/card"
import { Skeleton } from "../../../../../react/ui/skeleton"
import { ErrorState } from "../../../../../react/feedback/ErrorState"
import { TableAction } from "../../../../../react/list/TableAction"
import { useIntegrationsRegistry } from "../../../../../react/provider"
import { IntegrationStatusDot } from "../../../../../react/central/IntegrationBadges"
import { IntegrationTestDialog } from "../../../../../react/central/IntegrationTestDialog"
import { useIntegrations } from "../../../../../react/hooks/useIntegrations"
import { useIntegrationStatusLive } from "../../../../../react/hooks/useIntegrationStatusLive"
import { useAiCustomProvidersRealtime } from "../hooks/useAiCustomProviders"
import { CustomProviderDialog } from "./custom/CustomProviderDialog"
import { AI_PROVIDERS_HUB_ID } from "../../../constants"

/** Provedores de IA integrados (fixos e customizados): status, teste de conexão, acesso à página de cada um e "Adicionar provedor customizado". */
export function AiProvidersTab() {
    const registry = useIntegrationsRegistry()
    const { data = [], isLoading, isError, refetch } = useIntegrations()
    // Integrações hospedadas como aba (Cotação do dólar, Preços de modelos) não são provedores.
    const providers = data.filter((integration) => integration.parent === AI_PROVIDERS_HUB_ID && !integration.hostTab)
    const [testing, setTesting] = useState<string | null>(null)
    const [adding, setAdding] = useState(false)
    useIntegrationStatusLive(providers.map((provider) => provider.id))
    useAiCustomProvidersRealtime()

    return (
        <Card>
            <CardHeaderWithActions
                actions={
                    <Button type="button" size="sm" className="gap-1.5" onClick={() => setAdding(true)}>
                        <Plus className="h-4 w-4" aria-hidden />
                        Adicionar provedor customizado
                    </Button>
                }
            >
                <CardTitle className="text-base">Provedores</CardTitle>
                <CardDescription>Configure cada provedor na própria página. Os agentes escolhem entre os provedores conectados.</CardDescription>
            </CardHeaderWithActions>
            <CardContent className="p-0">
                {isLoading ? (
                    <div className="space-y-2 p-4">
                        <Skeleton className="h-14 w-full" />
                        <Skeleton className="h-14 w-full" />
                    </div>
                ) : isError ? (
                    <ErrorState title="Não foi possível carregar os provedores" description="Tente novamente." onRetry={() => void refetch()} />
                ) : (
                    <motion.ul initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.05 } } }} className="divide-y border-t">
                        {providers.map((provider) => (
                            <motion.li key={provider.id} variants={{ hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } }} transition={{ duration: 0.2 }} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50">
                                <IntegrationStatusDot health={provider.health} />
                                <Link href={provider.path || registry.path(provider.id)} className="group flex min-w-0 flex-1 items-center gap-3">
                                    <span className="min-w-0 flex-1">
                                        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                                            <span className="min-w-0 truncate">{provider.name}</span>
                                            {!provider.configured && (
                                                <Badge variant="outline" className="shrink-0 whitespace-nowrap text-[10px] font-normal text-muted-foreground">
                                                    Não configurado
                                                </Badge>
                                            )}
                                        </span>
                                        <span className="block truncate text-xs text-muted-foreground" title={provider.description}>
                                            {provider.description}
                                        </span>
                                    </span>
                                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                                </Link>
                                {(provider.capabilities?.test ?? true) && <TableAction type="test" onClick={() => setTesting(provider.id)} />}
                            </motion.li>
                        ))}
                    </motion.ul>
                )}
            </CardContent>
            <IntegrationTestDialog integrationId={testing} onOpenChange={(open) => !open && setTesting(null)} />
            <CustomProviderDialog target={null} open={adding} onOpenChange={setAdding} />
        </Card>
    )
}
