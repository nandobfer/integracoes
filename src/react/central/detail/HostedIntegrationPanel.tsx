"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { PlugZap } from "lucide-react"
import { isCardManagedField, type IntegrationDef, type IntegrationId, type PublicFieldValue } from "../../../index"
import { FULL_CAPABILITIES, INTEGRATION_UNTESTED_MESSAGE, type IntegrationDetailDto } from "../../../core/dto"
import { formatLogTimestamp } from "../../../core/log-format"
import { Button } from "../../ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardHeaderWithActions, CardTitle } from "../../ui/card"
import { Skeleton } from "../../ui/skeleton"
import { ErrorState } from "../../feedback/ErrorState"
import { useIntegration } from "../../hooks/useIntegrations"
import { useIntegrationStatusLive } from "../../hooks/useIntegrationStatusLive"
import { clientDefinition, useIntegrationsRegistry } from "../../provider"
import { IntegrationStatusDot } from "../IntegrationBadges"
import { IntegrationTestDialog } from "../IntegrationTestDialog"
import { useHostedDebugTarget } from "./debug-toggle-context"
import { ApiDocsCard } from "./ApiDocsCard"
import { DETAIL_ACTIONS_CLASS, DetailActions } from "./DetailActions"
import { cardMotion, FIELD_GRID } from "./draft"
import { hasApiDocs } from "./EditorForm"
import { ExplorerPane } from "./ExplorerPane"
import { PublicFieldsCard } from "./PublicFieldsCard"
import { SecretFieldsCard } from "./SecretFieldsCard"
import { useIntegrationDraft } from "./useIntegrationDraft"

export interface HostedIntegrationPanelProps {
    /** Integração hospedada (ex.: `fx_ptax` como aba de "Provedores de IA"). */
    id: IntegrationId
    /** Avisa a página de que há alterações não salvas (trocar de aba pede descarte). */
    onDirtyChange?: (dirty: boolean) => void
    /** Avisa a página de que uma gravação está em andamento (a troca de aba espera ela terminar). */
    onPendingChange?: (pending: boolean) => void
}

const formMotion = {
    initial: { opacity: 0, x: -24 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -24 },
    transition: { duration: 0.22, ease: "easeOut" },
} as const

/** Cabeçalho de card (título e descrição) no skeleton. */
function SkeletonCardHeader() {
    return (
        <CardHeader>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
        </CardHeader>
    )
}

/**
 * Mesma estrutura do painel carregado: o resumo no leiaute responsivo do `CardHeaderWithActions` (o "Testar conexão"
 * desce para a própria linha em card estreito), a Documentação da API (quando a integração tem), os campos públicos e
 * o rodapé Desfazer/Salvar.
 */
export function HostedIntegrationPanelSkeleton({ apiDocs = true, fields = 1, actions = true }: { apiDocs?: boolean; fields?: number; actions?: boolean }) {
    return (
        <div className="flex min-w-0 flex-col gap-6" role="status" aria-label="Carregando integração">
            <Card>
                <CardHeaderWithActions actions={<Skeleton className="h-8 w-36" />}>
                    <Skeleton className="h-5 w-56" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-40" />
                </CardHeaderWithActions>
            </Card>
            {apiDocs && (
                <Card>
                    <SkeletonCardHeader />
                    <CardContent className="space-y-2">
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-9 w-full" />
                    </CardContent>
                </Card>
            )}
            {fields > 0 && (
                <Card>
                    <SkeletonCardHeader />
                    <CardContent className={FIELD_GRID}>
                        {Array.from({ length: fields }, (_, index) => (
                            <div key={index} className="space-y-2">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-9 w-full" />
                                <Skeleton className="h-3 w-48" />
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}
            {actions && (
                <div className={DETAIL_ACTIONS_CLASS}>
                    <Skeleton className="h-9 w-28" />
                    <Skeleton className="h-9 w-24" />
                </div>
            )}
        </div>
    )
}

/**
 * Editor de uma integração hospedada como aba de outra página (`hostTab` na definição): resumo com status e "Testar
 * conexão", a Documentação da API (URL do Swagger e explorador, que substitui o formulário na aba), os campos públicos
 * e privados e o rodapé Desfazer/Salvar, com as mesmas regras da página da integração (`useIntegrationDraft`).
 * Enquanto a aba está aberta, o botão de logs do título da página mostra os logs desta integração. Tem `<form>`
 * próprio: não monte dentro de outro formulário.
 */
export function HostedIntegrationPanel({ id, onDirtyChange, onPendingChange }: HostedIntegrationPanelProps) {
    const registry = useIntegrationsRegistry()
    const { data, isLoading, isError, refetch } = useIntegration(id)
    useIntegrationStatusLive([id])
    if (isLoading) {
        const known = registry.get(id)
        return <HostedIntegrationPanelSkeleton apiDocs={known ? hasApiDocs(known) : true} fields={known ? Math.max(visiblePublicFields(known).length, 1) : 1} />
    }
    if (isError || !data) return <ErrorState title="Não foi possível carregar a integração" description="Tente novamente." onRetry={() => void refetch()} />
    return <HostedIntegrationForm id={id} data={data} onDirtyChange={onDirtyChange} onPendingChange={onPendingChange} />
}

const visiblePublicFields = (def: IntegrationDef) => def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group)

function HostedIntegrationForm({ id, data, onDirtyChange, onPendingChange }: HostedIntegrationPanelProps & { data: IntegrationDetailDto }) {
    const registry = useIntegrationsRegistry()
    const def = (data.definition ?? registry.get(id) ?? clientDefinition(id))!
    const capabilities = data.capabilities ?? FULL_CAPABILITIES
    const readOnly = !capabilities.edit
    const { draft, setDraft, dirty, pending, save, undo } = useIntegrationDraft(id, def, data)
    const [testing, setTesting] = useState(false)
    const [exploring, setExploring] = useState(false)
    useHostedDebugTarget({ id, name: def.name, available: capabilities.logs })

    useEffect(() => {
        onDirtyChange?.(dirty)
    }, [dirty, onDirtyChange])
    useEffect(() => () => onDirtyChange?.(false), [onDirtyChange])
    useEffect(() => {
        onPendingChange?.(pending)
    }, [pending, onPendingChange])
    useEffect(() => () => onPendingChange?.(false), [onPendingChange])

    const setPublic = (key: string, value: PublicFieldValue | "") => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }))
    const publicFields = visiblePublicFields(def)
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field))
    const testable = capabilities.test && data.testable !== false

    return (
        <AnimatePresence mode="wait" initial={false}>
            {exploring && data.swaggerUrl ? (
                <ExplorerPane key="explorer" id={id} integrationName={def.name} swaggerUrl={data.swaggerUrl} onBack={() => setExploring(false)} />
            ) : (
                <motion.form
                    key="form"
                    {...formMotion}
                    className="flex min-w-0 flex-col gap-6"
                    aria-label={def.name}
                    onSubmit={(event) => {
                        event.preventDefault()
                        if (dirty && !readOnly) void save()
                    }}
                >
                    <motion.div {...cardMotion}>
                        <Card>
                            <CardHeaderWithActions
                                actions={
                                    testable ? (
                                        <Button type="button" variant="outline" size="sm" className="gap-1.5 bg-transparent" onClick={() => setTesting(true)}>
                                            <PlugZap className="h-4 w-4" aria-hidden />
                                            Testar conexão
                                        </Button>
                                    ) : null
                                }
                            >
                                <CardTitle className="flex items-center gap-2 text-base">
                                    {def.name}
                                    <IntegrationStatusDot health={data.health} />
                                </CardTitle>
                                <CardDescription>{def.description}</CardDescription>
                                {data.health.status === "untested" && <p className="text-xs text-muted-foreground">{INTEGRATION_UNTESTED_MESSAGE}.</p>}
                                {data.updatedAt && <p className="text-xs text-muted-foreground">Última alteração em {formatLogTimestamp(data.updatedAt).slice(0, 16)}</p>}
                            </CardHeaderWithActions>
                        </Card>
                    </motion.div>
                    {hasApiDocs(def) && <ApiDocsCard data={data} draft={draft} setDraft={setDraft} dirty={dirty} readOnly={readOnly} canExplore={capabilities.explore} onExplore={() => setExploring(true)} />}
                    {publicFields.length > 0 && <PublicFieldsCard fields={publicFields} data={data} publicValues={draft.publicValues} setPublic={setPublic} readOnly={readOnly} />}
                    {secretFields.length > 0 && <SecretFieldsCard fields={secretFields} data={data} draft={draft} setDraft={setDraft} readOnly={readOnly} canReveal={capabilities.reveal} />}
                    {!readOnly && <DetailActions dirty={dirty} pending={pending} onUndo={undo} />}
                    <IntegrationTestDialog integrationId={testing ? id : null} onOpenChange={(open) => !open && setTesting(false)} />
                </motion.form>
            )}
        </AnimatePresence>
    )
}
