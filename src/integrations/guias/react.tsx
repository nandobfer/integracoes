"use client"

import { AnimatePresence, motion } from "framer-motion"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { cardMotion } from "../../react/central/detail/draft"
import { urlFilterCodecs, useUrlFilters, type UrlFilterSchema } from "../../react/hooks/useUrlFilters"
import { useTargetProps } from "../../react/provider"
import { GUIAS_INTEGRATION_ID, type GuideSituation } from "./index"
import { GuideDetailView } from "./ui/GuideDetailView"
import { GuidesList } from "./ui/GuidesList"
import { useGuidesRealtime } from "./ui/hooks"
import { GuiasOptionsProvider, type GuiasClientOptions } from "./ui/options"

/**
 * Telas dos Guias: a lista (filtro de situação na URL) e o guia aberto (`?guia=`), com rascunho, passos, prévia,
 * publicação versionada, histórico, "Tornar ativa", ativar e arquivar. Sem permissão de editar, tudo fica somente
 * leitura. O app injeta os campos de cada passo, a prévia do conteúdo, a abertura na tela real e os textos.
 */

export * from "./ui/hooks"
export { GuideDetailView, GuideHistory, GuideStatusControls, GuideVersionModal } from "./ui/GuideDetailView"
export { GuideEditor, GuidePublishDialog } from "./ui/GuideEditor"
export { GuidesList, NewGuideDialog } from "./ui/GuidesList"
export { formatGuideDateTime, GuiasOptionsProvider, useGuiasOptions } from "./ui/options"
export type { GuiasClientOptions, GuiasClientTexts, GuideContentPreviewComponent, GuideOpenOnScreenDialog, GuideStepFieldsComponent, GuideUnsavedGuard } from "./ui/options"

const SITUATIONS = ["todos", "ativos", "inativos", "arquivados"] as const satisfies readonly GuideSituation[]
const DEFAULTS: { guia: string; situacao: GuideSituation } = { guia: "", situacao: "todos" }
const SCHEMA: UrlFilterSchema<typeof DEFAULTS> = { guia: urlFilterCodecs.string(), situacao: urlFilterCodecs.string<GuideSituation>(SITUATIONS) }

/** Card dos guias: lista ou o guia aberto, com a URL como fonte única. */
export function GuidesCard({ readOnly = false, options }: { readOnly?: boolean; options: GuiasClientOptions }) {
    const canEdit = !readOnly
    const [filters, setFilters] = useUrlFilters(DEFAULTS, SCHEMA)
    const target = useTargetProps("guias.lista")
    useGuidesRealtime()

    return (
        <GuiasOptionsProvider options={options}>
            <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.05 }} {...target}>
                <AnimatePresence mode="wait" initial={false}>
                    {filters.guia ? (
                        <motion.div key={`guia-${filters.guia}`} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
                            <GuideDetailView id={filters.guia} canEdit={canEdit} onBack={() => setFilters((current) => ({ ...current, guia: "" }))} />
                        </motion.div>
                    ) : (
                        <motion.div key="lista" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.18 }}>
                            <GuidesList situacao={filters.situacao} onSituacao={(situacao) => setFilters((current) => ({ ...current, situacao }))} canEdit={canEdit} onOpen={(id) => setFilters((current) => ({ ...current, guia: id }))} />
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </GuiasOptionsProvider>
    )
}

/** Adaptador de cliente: o card dos guias no editor padrão (acima dos campos da janela do guia). */
export function guiasClient(options: GuiasClientOptions): IntegrationClientAdapter {
    return defineIntegrationClient({ id: GUIAS_INTEGRATION_ID, cards: ({ readOnly }: IntegrationEditorFormProps) => <GuidesCard readOnly={readOnly} options={options} /> })
}
