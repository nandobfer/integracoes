"use client"

import Link from "next/link.js"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ChevronRight, SearchX } from "lucide-react"
import { INTEGRATION_UNTESTED_MESSAGE } from "../../core/dto"
import { EmptyState } from "../feedback/EmptyState"
import { CadastroHeader } from "../list/CadastroHeader"
import { CadastroTableCard } from "../list/CadastroTableCard"
import { CadastroTableSkeleton } from "../list/CadastroTableSkeleton"
import { Badge } from "../ui/badge"
import { InDevelopmentBadge } from "../ui/in-development-badge"
import { useIntegrationsRegistry } from "../provider"
import { useTopLevelIntegrations } from "../hooks/useTopLevelIntegrations"
import { useUrlFilters } from "../hooks/useUrlFilters"
import { IntegrationStatusDot, SourceBadge } from "./IntegrationBadges"
import { IntegrationIcon } from "./IntegrationIcon"
import { IntegrationActionDialogs, useIntegrationActionDialogs } from "./IntegrationActionDialogs"
import { IntegrationRowActions } from "./IntegrationRowActions"
import { IntegrationListFilters } from "./IntegrationListFilters"
import { DEFAULT_INTEGRATION_FILTERS, INTEGRATION_FILTERS_SCHEMA, filterIntegrations, hasActiveIntegrationFilters } from "./integration-filters"

/**
 * Lista das integrações. Cada linha é um card clicável (o próprio link navega para a página da
 * integração), com os botões "Testar conexão" e "Logs de debug" fora do link. Mesmo desenho do card
 * dos provedores de IA (`AiProvidersTab`). Na lista principal, o cartão de filtros (busca, origem, situação e
 * configuração, na URL) recorta o que o servidor já liberou; a lista das filhas (`parentId`) fica sem filtros.
 */
export function IntegrationList({ parentId }: { parentId?: string } = {}) {
    const { integrations: all, isLoading, isError } = useTopLevelIntegrations(parentId)
    // Integrações futuras: só a linha informativa, sem status, teste, debug nem edição (só na lista principal).
    const registry = useIntegrationsRegistry()
    const dialogs = useIntegrationActionDialogs()
    const [urlFilters, setFilters, resetFilters] = useUrlFilters(DEFAULT_INTEGRATION_FILTERS, INTEGRATION_FILTERS_SCHEMA)
    const filters = parentId ? DEFAULT_INTEGRATION_FILTERS : urlFilters
    const { items: integrations, inDevelopment } = filterIntegrations(all, parentId ? [] : registry.inDevelopment(), filters)
    const visibleCount = integrations.length + inDevelopment.length
    const emptyByFilter = !isLoading && !isError && visibleCount === 0 && hasActiveIntegrationFilters(filters)
    const reduceMotion = useReducedMotion()
    const rowMotion = {
        initial: { opacity: 0, y: reduceMotion ? 0 : 6 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: reduceMotion ? 0 : -4 },
        transition: { duration: 0.2, ease: "easeOut" as const },
    }

    return (
        <div className="flex flex-col gap-6">
            {/* Dentro da página da mãe (`parentId`), só a lista das filhas. */}
            {!parentId && <CadastroHeader title="Integrações" description="Serviços usados pelo app: status da conexão, configuração e logs de debug" />}

            {!parentId && <IntegrationListFilters filters={filters} setFilters={setFilters} onClear={resetFilters} total={visibleCount} />}

            <CadastroTableCard>
                {isLoading ? (
                    <CadastroTableSkeleton columns={4} rows={6} />
                ) : isError ? (
                    <p className="p-6 text-center text-sm text-destructive">Não foi possível carregar as integrações.</p>
                ) : emptyByFilter ? (
                    <EmptyState
                        icon={SearchX}
                        title="Nenhuma integração encontrada com esses filtros"
                        description="Revise a busca ou os filtros para ver outras integrações."
                        actionLabel="Limpar filtros"
                        onAction={resetFilters}
                    />
                ) : (
                    <ul className="divide-y">
                        <AnimatePresence initial={false}>
                        {integrations.map((integration) => (
                            <motion.li
                                key={integration.id}
                                {...rowMotion}
                                className="flex items-center gap-3 py-3 transition-colors hover:bg-muted/50"
                            >
                                <IntegrationStatusDot health={integration.health} />
                                <Link href={integration.path || registry.path(integration.id)} className="group flex min-w-0 flex-1 items-center gap-3">
                                    <span className="min-w-0 flex-1">
                                        <span className="flex flex-wrap items-center gap-2 font-medium">
                                            <IntegrationIcon icon={integration.icon} />
                                            {integration.name}
                                            <SourceBadge source={integration.source} />
                                            {integration.testable === false && (
                                                <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground" title={INTEGRATION_UNTESTED_MESSAGE}>
                                                    Sem teste de conexão
                                                </Badge>
                                            )}
                                            {!integration.configured && (
                                                <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground">
                                                    Não configurado
                                                </Badge>
                                            )}
                                        </span>
                                        <span className="block truncate text-xs text-muted-foreground" title={integration.description}>
                                            {integration.description}
                                        </span>
                                    </span>
                                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                                </Link>
                                <IntegrationRowActions
                                    onTest={() => dialogs.openTest(integration.id)}
                                    onDebug={() => dialogs.openDebug(integration.id)}
                                    canTest={integration.capabilities?.test ?? true}
                                    canLogs={integration.capabilities?.logs ?? true}
                                    testable={integration.testable ?? true}
                                />
                            </motion.li>
                        ))}
                        {inDevelopment.map((item) => (
                            <motion.li
                                key={item.id}
                                {...rowMotion}
                                className="flex items-center gap-3 py-3 opacity-70"
                                aria-disabled="true"
                            >
                                <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground/30" aria-hidden />
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium text-muted-foreground">{item.name}</p>
                                    <p className="truncate text-xs text-muted-foreground" title={item.description}>
                                        {item.description}
                                    </p>
                                </div>
                                <InDevelopmentBadge />
                            </motion.li>
                        ))}
                        </AnimatePresence>
                    </ul>
                )}
            </CadastroTableCard>

            <IntegrationActionDialogs state={dialogs} />
        </div>
    )
}
