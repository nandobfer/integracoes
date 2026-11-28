"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Layers, Settings2, Users } from "lucide-react"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { DetailHeader } from "../../react/central/detail/DetailHeader"
import { IntegrationTabs, type IntegrationTabDef } from "../../react/central/tabs/IntegrationTabs"
import { useIntegrationTab } from "../../react/central/tabs/useIntegrationTab"
import { ErrorState } from "../../react/feedback/ErrorState"
import { apiErrorMessage } from "../../react/runtime"
import { Skeleton } from "../../react/ui/skeleton"
import { DEFAULT_PERFIX_TEXTS, PerfixRolesOverview, PerfixScopesCard, PerfixVersionCard, SignupSettingsCard, type PerfixTexts } from "./components"
import { usePerfixOverview } from "./hooks"
import { PERFIX_INTEGRATION_ID, PERFIX_TABS, type PerfixTab } from "./index"

export * from "./components"
export * from "./hooks"

const ICONS = { geral: Settings2, perfis: Users, escopos: Layers } as const
const TABS: readonly IntegrationTabDef<PerfixTab>[] = PERFIX_TABS.map((item) => ({ ...item, icon: ICONS[item.id] }))
const TAB_IDS = PERFIX_TABS.map((item) => item.id)

/** Perfis e escopos lidos uma vez para as abas Perfis e Escopos. */
function OverviewTab({ tab, texts }: { tab: Exclude<PerfixTab, "geral">; texts: PerfixTexts }) {
    const query = usePerfixOverview()
    return (
        <AnimatePresence mode="wait" initial={false}>
            {query.isLoading ? (
                <motion.div key="loading" exit={{ opacity: 0 }}>
                    <Skeleton className="h-48 w-full" />
                </motion.div>
            ) : query.isError || !query.data ? (
                <motion.div key="error">
                    <ErrorState title="Não foi possível carregar os perfis" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                </motion.div>
            ) : (
                <motion.div key={tab} className="flex flex-col gap-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
                    {tab === "perfis" ? <PerfixRolesOverview overview={query.data} texts={texts} /> : <PerfixScopesCard scopes={query.data.escopos} />}
                </motion.div>
            )}
        </AnimatePresence>
    )
}

/**
 * Página da integração Perfix em abas: Geral (versão em uso e o cadastro de novos usuários, que grava pela própria rota
 * com o salvar dele), Perfis (globais e por grupo, só leitura) e Escopos.
 */
export function PerfixEditorForm({ def, data, readOnly, texts = DEFAULT_PERFIX_TEXTS }: IntegrationEditorFormProps & { texts?: PerfixTexts }) {
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab<PerfixTab>(TAB_IDS, "geral", false, () => undefined)
    return (
        <motion.div key="form" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22, ease: "easeOut" }} className="flex min-w-0 flex-col gap-6">
            <DetailHeader def={def} data={data} hasAnySecret={false} />
            <IntegrationTabs tabs={TABS} active={tab} onSelect={requestTab} pendingTab={pendingTab} onConfirmDiscard={confirmDiscard} onCancelDiscard={cancelDiscard} label="Seções do Perfix">
                {tab === "geral" ? (
                    <>
                        <PerfixVersionCard />
                        <SignupSettingsCard readOnly={readOnly} texts={texts} />
                    </>
                ) : (
                    <OverviewTab tab={tab} texts={texts} />
                )}
            </IntegrationTabs>
        </motion.div>
    )
}

/** Adaptador de cliente: o editor em abas, com os textos e atalhos do app. */
export function perfixClient(options: { texts?: Partial<PerfixTexts> } = {}): IntegrationClientAdapter {
    const texts = { ...DEFAULT_PERFIX_TEXTS, ...options.texts }
    return defineIntegrationClient({ id: PERFIX_INTEGRATION_ID, editor: (props) => <PerfixEditorForm {...props} texts={texts} /> })
}
