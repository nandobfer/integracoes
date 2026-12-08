"use client"

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { PlugZap } from "lucide-react"
import { isCardManagedField, SWAGGER_URL_DESCRIPTION, type IntegrationDef, type IntegrationId, type PublicFieldValue } from "../../../index"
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
import { PUBLIC_FIELDS_DESCRIPTION, PublicFieldsCard } from "./PublicFieldsCard"
import { Label } from "../../ui/label"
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

const SKELETON_FILL = "pointer-events-none absolute inset-0 animate-pulse rounded-md bg-muted"

/**
 * Texto do skeleton: o mesmo texto do painel, invisível, sob o bloco pulsante. Ocupa as mesmas linhas em qualquer
 * largura (quebra igual à do conteúdo carregado), então nada pula quando os dados chegam.
 */
function SkeletonText({ text }: { text: string }) {
    return (
        <>
            <span className="invisible">{text}</span>
            <span aria-hidden className={SKELETON_FILL} />
        </>
    )
}

/** Bloco do skeleton com a altura de um controle (campo, botão). */
function SkeletonBlock({ className }: { className: string }) {
    return <Skeleton className={className} />
}

/** Mesmo texto das descrições do card "Documentação da API" sem autenticação automática e do Última alteração. */
const API_DOCS_DESCRIPTION = "Sem autenticação automática: o explorador chama a API sem credenciais."
const UPDATED_AT_SAMPLE = "Última alteração em 00/00/0000 00:00"
/** Linha do resumo sem configuração salva (valores padrão): curta, cabe numa linha como a da data. */
const NEVER_SAVED_TEXT = "Usando os valores padrão"

/**
 * Mesma estrutura e os mesmos textos (invisíveis) do painel carregado: o resumo no leiaute responsivo do
 * `CardHeaderWithActions` (o "Testar conexão" desce para a própria linha em card estreito), a Documentação da API
 * (rótulo, linha da URL com o Explorar e o texto de ajuda), os campos públicos (rótulo, campo e descrição de cada um)
 * e o rodapé Desfazer/Salvar. Sem a definição, um campo genérico.
 */
export function HostedIntegrationPanelSkeleton({ def, actions = true }: { def?: IntegrationDef; actions?: boolean }) {
    const fields = def ? visiblePublicFields(def) : []
    const apiDocs = def ? hasApiDocs(def) : true
    return (
        <div className="flex min-w-0 flex-col gap-6" role="status" aria-label="Carregando integração">
            <Card>
                <CardHeaderWithActions actions={<SkeletonBlock className="h-8 w-40" />}>
                    <CardTitle className="relative flex items-center gap-2 text-base">
                        <SkeletonText text={def?.name ?? "Integração"} />
                    </CardTitle>
                    <CardDescription className="relative">
                        <SkeletonText text={def?.description ?? "Carregando a integração"} />
                    </CardDescription>
                    <p className="relative text-xs text-muted-foreground">
                        <SkeletonText text={UPDATED_AT_SAMPLE} />
                    </p>
                </CardHeaderWithActions>
            </Card>
            {apiDocs && (
                <Card>
                    <CardHeader>
                        <CardTitle className="relative text-base">
                            <SkeletonText text="Documentação da API" />
                        </CardTitle>
                        <CardDescription className="relative">
                            <SkeletonText text={API_DOCS_DESCRIPTION} />
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-1.5">
                            <Label className="relative flex items-center gap-1.5">
                                <SkeletonText text="Documentação Swagger (OpenAPI)" />
                            </Label>
                            <div className="flex gap-2">
                                <SkeletonBlock className="h-9 min-w-0 flex-1" />
                                <SkeletonBlock className="h-9 w-28 shrink-0" />
                            </div>
                            <p className="relative text-xs text-muted-foreground">
                                <SkeletonText text={SWAGGER_URL_DESCRIPTION} />
                            </p>
                        </div>
                    </CardContent>
                </Card>
            )}
            <Card>
                <CardHeader>
                    <CardTitle className="relative text-base">
                        <SkeletonText text="Campos públicos" />
                    </CardTitle>
                    <CardDescription className="relative">
                        <SkeletonText text={PUBLIC_FIELDS_DESCRIPTION} />
                    </CardDescription>
                </CardHeader>
                <CardContent className={FIELD_GRID}>
                    {(fields.length > 0 ? fields : [{ key: "campo", label: "Campo", description: undefined, required: false }]).map((field) => (
                        <div key={field.key} className="space-y-1.5">
                            <Label className="relative">
                                <SkeletonText text={`${field.label}${field.required ? " *" : ""}`} />
                            </Label>
                            <SkeletonBlock className="h-9 w-full" />
                            {field.description && (
                                <p className="relative text-xs text-muted-foreground">
                                    <SkeletonText text={field.description} />
                                </p>
                            )}
                        </div>
                    ))}
                </CardContent>
            </Card>
            {actions && (
                <div className={DETAIL_ACTIONS_CLASS}>
                    <SkeletonBlock className="h-9 w-28" />
                    <SkeletonBlock className="h-9 w-24" />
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
        return <HostedIntegrationPanelSkeleton def={registry.get(id)} />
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
    useEffect(() => () => onPendingChange?.(false), [onPendingChange])
    // A página fica sabendo da gravação no próprio envio (síncrono), não depois da notificação da mutação: uma troca de
    // aba (ou um descarte já aberto) que chegue nesse intervalo também espera.
    const saving = useRef(false)
    const submit = async () => {
        if (saving.current) return
        saving.current = true
        onPendingChange?.(true)
        try {
            await save()
        } finally {
            saving.current = false
            onPendingChange?.(false)
        }
    }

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
                        if (dirty && !readOnly) void submit()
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
                                {/* Sempre uma linha (com ou sem data), a mesma que o skeleton reserva: nada sobe quando os dados chegam. */}
                                <p className="text-xs text-muted-foreground">{data.updatedAt ? `Última alteração em ${formatLogTimestamp(data.updatedAt).slice(0, 16)}` : NEVER_SAVED_TEXT}</p>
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
