"use client"

import { useId, useMemo, useRef, useState } from "react"
import { AnimatePresence } from "framer-motion"
import { cn } from "../../lib/utils"
import type { IntegrationId } from "../../../index"
import { useScrollViewportHeight } from "../../hooks/useScrollViewportHeight"
import { useMediaQuery } from "../../hooks/useMediaQuery"
import { FULL_CAPABILITIES, type IntegrationDetailDto } from "../../../core/dto"
import { clientDefinition, integrationPagePath, useClientAdapter, useIntegrationsContext } from "../../provider"
import { IntegrationTabRouteProvider } from "../tabs/useIntegrationTab"
import { useIntegrationDraft } from "./useIntegrationDraft"
import { EditorForm } from "./EditorForm"
import { ExplorerPane } from "./ExplorerPane"
import { IntegrationDebugDialog } from "../IntegrationDebugDialog"
import { DEBUG_DIALOG_MEDIA_QUERY, IntegrationDebugTargetProvider, IntegrationDebugToggleProvider, type IntegrationDebugTarget } from "./debug-toggle-context"
import { LogsPanel } from "./LogsPanel"
import { useLogsMaximized } from "./useLogsMaximized"

export function IntegrationEditor({ id, data }: { id: IntegrationId; data: IntegrationDetailDto }) {
    // A definição vem da API (vale também para as integrações criadas em tempo de execução); sem ela,
    // a do registro do app.
    const { registry, tabRoute } = useIntegrationsContext()
    const def = (data.definition ?? registry.get(id) ?? clientDefinition(id))!
    const tabRouteValue = useMemo(() => ({ hook: tabRoute, basePath: integrationPagePath(registry, def) }), [tabRoute, registry, def])
    const Editor = useClientAdapter(def)?.editor ?? EditorForm
    const capabilities = data.capabilities ?? FULL_CAPABILITIES
    const { draft, setDraft, dirty, pending, save, undo } = useIntegrationDraft(id, def, data)
    // Explorador substitui o formulário na coluna da esquerda (o debug segue à direita).
    const [exploring, setExploring] = useState(false)
    const gridRef = useRef<HTMLDivElement>(null)
    // Logs de debug (sempre ativos) abertos pelo botão do título: começam fechados e abrir/fechar não grava nada.
    const [debugOpen, setDebugOpen] = useState(false)
    // Aba hospedada ativa (ex.: Cotação do dólar em Provedores de IA): o botão do título mostra os logs dela.
    const [hostedTarget, setHostedTarget] = useState<IntegrationDebugTarget | null>(null)
    const debugId = hostedTarget?.id ?? id
    const [openFor, setOpenFor] = useState(debugId)
    // Ajuste durante o render (sem efeito): outra integração (ou outro alvo dos logs) fecha os logs.
    if (openFor !== debugId) {
        setOpenFor(debugId)
        setDebugOpen(false)
    }
    // Tela estreita: os logs abrem na janela; a coluna ao lado do formulário só existe a partir de `xl`.
    const narrow = useMediaQuery(DEBUG_DIALOG_MEDIA_QUERY)
    const columnOpen = debugOpen && !narrow
    const panelId = useId()
    // Debug ocupa exatamente a área visível do <main> rolável: a última linha sempre aparece.
    const debugHeight = useScrollViewportHeight(gridRef, columnOpen)
    const { logsCardRef, logsMaximized, setLogsMaximized } = useLogsMaximized(columnOpen)
    const debugAvailable = hostedTarget ? hostedTarget.available : capabilities.logs
    const debugToggle = useMemo(
        () => ({ available: debugAvailable, open: debugOpen, toggle: () => setDebugOpen((open) => !open), panelId }),
        [debugAvailable, debugOpen, panelId],
    )

    return (
        <IntegrationTabRouteProvider value={tabRouteValue}>
        <IntegrationDebugTargetProvider value={setHostedTarget}>
        <IntegrationDebugToggleProvider value={debugToggle}>
            {/* Sem `layout` aqui de propósito: a projeção de layout do framer-motion dentro do
                <motion.main> que anima a troca de rota (e rola) media errado quando o editor montava
                no meio da entrada, deixando a tela em branco de vez em quando. */}
            <div
                ref={gridRef}
                className={cn(
                    "grid items-start gap-6",
                    columnOpen && "xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]",
                )}
            >
                <AnimatePresence mode="wait" initial={false}>
                    {exploring && data.swaggerUrl ? (
                        <ExplorerPane
                            key="explorer"
                            id={id}
                            integrationName={def.name}
                            swaggerUrl={data.swaggerUrl}
                            onBack={() => setExploring(false)}
                        />
                    ) : (
                        <Editor
                            key="form"
                            def={def}
                            data={data}
                            draft={draft}
                            setDraft={setDraft}
                            dirty={dirty}
                            pending={pending}
                            onSave={save}
                            onUndo={undo}
                            onExplore={() => setExploring(true)}
                            readOnly={!capabilities.edit}
                            capabilities={capabilities}
                        />
                    )}
                </AnimatePresence>

                <LogsPanel
                    id={debugId}
                    name={hostedTarget?.name}
                    visible={columnOpen}
                    debugHeight={debugHeight}
                    logsCardRef={logsCardRef}
                    maximized={logsMaximized}
                    onMaximizedChange={setLogsMaximized}
                    onClose={() => setDebugOpen(false)}
                    panelId={panelId}
                />
            </div>
            {/* Tela estreita: os logs abrem na mesma janela da lista de integrações. */}
            <IntegrationDebugDialog
                integrationId={debugOpen && narrow ? debugId : null}
                onOpenChange={(open) => !open && setDebugOpen(false)}
            />
        </IntegrationDebugToggleProvider>
        </IntegrationDebugTargetProvider>
        </IntegrationTabRouteProvider>
    )
}
