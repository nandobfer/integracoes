"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { PlugZap } from "lucide-react"
import { isCardManagedField, type IntegrationId, type PublicFieldValue } from "../../../index"
import { FULL_CAPABILITIES, INTEGRATION_UNTESTED_MESSAGE, type IntegrationDetailDto } from "../../../core/dto"
import { formatLogTimestamp } from "../../../core/log-format"
import { Button } from "../../ui/button"
import { Card, CardDescription, CardHeaderWithActions, CardTitle } from "../../ui/card"
import { Skeleton } from "../../ui/skeleton"
import { ErrorState } from "../../feedback/ErrorState"
import { useIntegration } from "../../hooks/useIntegrations"
import { useIntegrationStatusLive } from "../../hooks/useIntegrationStatusLive"
import { clientDefinition, useIntegrationsRegistry } from "../../provider"
import { IntegrationStatusDot } from "../IntegrationBadges"
import { IntegrationTestDialog } from "../IntegrationTestDialog"
import { useHostedDebugTarget } from "./debug-toggle-context"
import { DetailActions } from "./DetailActions"
import { cardMotion } from "./draft"
import { PublicFieldsCard } from "./PublicFieldsCard"
import { SecretFieldsCard } from "./SecretFieldsCard"
import { useIntegrationDraft } from "./useIntegrationDraft"

export interface HostedIntegrationPanelProps {
    /** Integração hospedada (ex.: `fx_ptax` como aba de "Provedores de IA"). */
    id: IntegrationId
    /** Avisa a página de que há alterações não salvas (trocar de aba pede descarte). */
    onDirtyChange?: (dirty: boolean) => void
}

/** Mesma estrutura do painel carregado: card de resumo, card de campos e rodapé. */
export function HostedIntegrationPanelSkeleton() {
    return (
        <div className="flex min-w-0 flex-col gap-6" role="status" aria-label="Carregando integração">
            <Card>
                <div className="space-y-2 p-6">
                    <Skeleton className="h-5 w-56" />
                    <Skeleton className="h-4 w-full max-w-md" />
                </div>
            </Card>
            <Card>
                <div className="space-y-4 p-6">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-9 w-full" />
                </div>
            </Card>
        </div>
    )
}

/**
 * Editor de uma integração hospedada como aba de outra página (`hostTab` na definição): resumo com status e "Testar
 * conexão", os campos públicos e privados e o rodapé Desfazer/Salvar, com as mesmas regras da página da integração
 * (`useIntegrationDraft`). Enquanto a aba está aberta, o botão de logs do título da página mostra os logs desta
 * integração. Tem `<form>` próprio: não monte dentro de outro formulário.
 */
export function HostedIntegrationPanel({ id, onDirtyChange }: HostedIntegrationPanelProps) {
    const { data, isLoading, isError, refetch } = useIntegration(id)
    useIntegrationStatusLive([id])
    if (isLoading) return <HostedIntegrationPanelSkeleton />
    if (isError || !data) return <ErrorState title="Não foi possível carregar a integração" description="Tente novamente." onRetry={() => void refetch()} />
    return <HostedIntegrationForm id={id} data={data} onDirtyChange={onDirtyChange} />
}

function HostedIntegrationForm({ id, data, onDirtyChange }: HostedIntegrationPanelProps & { data: IntegrationDetailDto }) {
    const registry = useIntegrationsRegistry()
    const def = (data.definition ?? registry.get(id) ?? clientDefinition(id))!
    const capabilities = data.capabilities ?? FULL_CAPABILITIES
    const readOnly = !capabilities.edit
    const { draft, setDraft, dirty, pending, save, undo } = useIntegrationDraft(id, def, data)
    const [testing, setTesting] = useState(false)
    useHostedDebugTarget({ id, name: def.name, available: capabilities.logs })

    useEffect(() => {
        onDirtyChange?.(dirty)
    }, [dirty, onDirtyChange])
    useEffect(() => () => onDirtyChange?.(false), [onDirtyChange])

    const setPublic = (key: string, value: PublicFieldValue | "") => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }))
    const publicFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group)
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field))
    const testable = capabilities.test && data.testable !== false

    return (
        <form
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
            {publicFields.length > 0 && <PublicFieldsCard fields={publicFields} data={data} publicValues={draft.publicValues} setPublic={setPublic} readOnly={readOnly} />}
            {secretFields.length > 0 && <SecretFieldsCard fields={secretFields} data={data} draft={draft} setDraft={setDraft} readOnly={readOnly} canReveal={capabilities.reveal} />}
            {!readOnly && <DetailActions dirty={dirty} pending={pending} onUndo={undo} />}
            <IntegrationTestDialog integrationId={testing ? id : null} onOpenChange={(open) => !open && setTesting(false)} />
        </form>
    )
}
