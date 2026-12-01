"use client"

import { motion } from "framer-motion"
import { KeyRound, MailCheck, MailPlus, Settings2, ShieldQuestion } from "lucide-react"
import type { PublicFieldValue } from "../../../index"
import type { IntegrationEditorFormProps } from "../../../react/adapter"
import { ApiDocsCard } from "../../../react/central/detail/ApiDocsCard"
import { DetailActions } from "../../../react/central/detail/DetailActions"
import { DetailHeader } from "../../../react/central/detail/DetailHeader"
import { hasApiDocs } from "../../../react/central/detail/EditorForm"
import { PublicFieldsCard } from "../../../react/central/detail/PublicFieldsCard"
import { IntegrationTabs, type IntegrationTabDef } from "../../../react/central/tabs/IntegrationTabs"
import { useIntegrationTab } from "../../../react/central/tabs/useIntegrationTab"
import { useTargetProps } from "../../../react/provider"
import { AUTH_TAB_FIELDS, AUTH_TABS, type AuthTab } from "../index"
import { InviteTab, SignupEmailTab } from "./AuthEmailTabs"
import { AuthMethodsCard } from "./AuthMethodsCard"
import { GoogleTab } from "./GoogleTab"
import { PasswordResetTab } from "./PasswordResetTab"

const ICONS = { geral: Settings2, google: KeyRound, recuperacao: ShieldQuestion, convite: MailPlus, confirmacao: MailCheck } as const
const TABS: readonly IntegrationTabDef<AuthTab>[] = AUTH_TABS.map((tab) => ({ ...tab, icon: ICONS[tab.id] }))
const TAB_IDS = AUTH_TABS.map((tab) => tab.id)
const SESSION_KEYS = new Set(["sessionMaxAgeDays", "sessionUpdateAgeDays"])

/** Aba "Geral": os provedores de entrada (interruptores) e a duração da sessão. */
function GeneralTab(props: IntegrationEditorFormProps & { onOpenGoogle: () => void }) {
    const { def, data, draft, setDraft, readOnly, dirty, capabilities, onExplore, onOpenGoogle } = props
    const target = useTargetProps("auth.sessao")
    const sessionFields = def.publicFields.filter((field) => SESSION_KEYS.has(field.key) && AUTH_TAB_FIELDS.geral.includes(field.key))
    const setPublic = (key: string, value: PublicFieldValue | "") => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }))
    return (
        <>
            {hasApiDocs(def) && <ApiDocsCard data={data} draft={draft} setDraft={setDraft} dirty={dirty} readOnly={readOnly} canExplore={capabilities.explore} onExplore={onExplore ?? (() => undefined)} />}
            <AuthMethodsCard data={data} draft={draft} setDraft={setDraft} readOnly={readOnly} onOpenGoogle={onOpenGoogle} />
            {sessionFields.length > 0 && (
                <PublicFieldsCard fields={sessionFields} data={data} publicValues={draft.publicValues} setPublic={setPublic} readOnly={readOnly} title="Sessão" description="Por quanto tempo a pessoa continua logada e de quanto em quanto tempo a sessão em uso é renovada." target={target} delay={0.1} />
            )}
        </>
    )
}

/**
 * Editor da Autenticação em abas: Geral (provedores de entrada e sessão), Google (credenciais OAuth e redirecionamento)
 * Esqueci minha senha (toda a configuração da recuperação), Convite por e-mail e Confirmação de cadastro (e-mails com
 * pré-visualização na marca do Tema). Um único rascunho, salvo pelo rodapé de cada aba; trocar
 * de aba com alterações não salvas pede descarte.
 */
export function AuthEditorForm(props: IntegrationEditorFormProps) {
    const { def, data, dirty, readOnly, pending, onSave, onUndo } = props
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab<AuthTab>(TAB_IDS, "geral", dirty, onUndo)
    return (
        <motion.div key="form" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22, ease: "easeOut" }} className="flex min-w-0 flex-col gap-6">
            <DetailHeader def={def} data={data} hasAnySecret={def.secretFields.length > 0} />
            <IntegrationTabs tabs={TABS} active={tab} onSelect={requestTab} pendingTab={pendingTab} onConfirmDiscard={confirmDiscard} onCancelDiscard={cancelDiscard} label="Seções da Autenticação">
                <form
                    className="flex min-w-0 flex-col gap-6"
                    onSubmit={(event) => {
                        event.preventDefault()
                        if (dirty && !readOnly) void onSave()
                    }}
                >
                    {tab === "geral" && <GeneralTab {...props} onOpenGoogle={() => requestTab("google")} />}
                    {tab === "google" && <GoogleTab {...props} />}
                    {tab === "recuperacao" && <PasswordResetTab {...props} />}
                    {tab === "convite" && <InviteTab {...props} />}
                    {tab === "confirmacao" && <SignupEmailTab {...props} />}
                    {!readOnly && <DetailActions dirty={dirty} pending={pending} onUndo={onUndo} />}
                </form>
            </IntegrationTabs>
        </motion.div>
    )
}
