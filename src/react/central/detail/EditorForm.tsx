"use client"

import { motion } from "framer-motion"
import { isCardManagedField, type PublicFieldValue } from "../../../index"
import type { IntegrationEditorFormProps } from "../../adapter"
import { useClientAdapter } from "../../provider"
import { ApiDocsCard } from "./ApiDocsCard"
import { CronJobsCard } from "./CronJobsCard"
import { DetailActions } from "./DetailActions"
import { DetailHeader } from "./DetailHeader"
import { PublicFieldsCard } from "./PublicFieldsCard"
import { SecretFieldsCard } from "./SecretFieldsCard"
import { SectionDraftContext, useSectionDraftHost } from "./section-draft"

/**
 * A integração tem API para documentar: `apiDocs: false` nunca (ex.: Tema, SMTP, sem API); senão, sem permissões
 * declaradas (Opex) sempre e, com permissões, só quando declara a chave de explorar.
 */
export function hasApiDocs(def: Pick<IntegrationEditorFormProps["def"], "permissions" | "apiDocs">): boolean {
    if (def.apiDocs === false) return false
    return !def.permissions || Boolean(def.permissions.explore)
}

/** Formulário de configuração da integração (coluna da esquerda). */
export function EditorForm(props: IntegrationEditorFormProps) {
    const { def, data, draft, setDraft, onExplore, readOnly, capabilities } = props
    // Um card com rascunho próprio (ex.: Planos) entra no mesmo rodapé "Desfazer"/"Salvar".
    const page = useSectionDraftHost(props)
    const adapter = useClientAdapter(def)
    const Cards = adapter?.cards
    const setPublic = (key: string, value: PublicFieldValue | "") =>
        setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }))

    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field))
    const regularFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group)
    const jobsField = def.publicFields.find((field) => field.kind === "cron-jobs")

    return (
        <SectionDraftContext.Provider value={page.context}>
        <motion.form
            key="form"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex min-w-0 flex-col gap-6"
            onSubmit={(event) => {
                event.preventDefault()
                if (page.dirty && !readOnly) void page.saveAll()
            }}
        >
            <DetailHeader def={def} data={data} hasAnySecret={def.secretFields.length > 0} />

            {hasApiDocs(def) && (
                <ApiDocsCard data={data} draft={draft} setDraft={setDraft} dirty={props.dirty} readOnly={readOnly} canExplore={capabilities.explore} onExplore={onExplore ?? (() => undefined)} />
            )}

            {Cards && <Cards {...props} dirty={page.dirty} pending={page.pending} onUndo={page.undoAll} />}

            {regularFields.length > 0 && (
                <PublicFieldsCard fields={regularFields} data={data} publicValues={draft.publicValues} setPublic={setPublic} readOnly={readOnly} />
            )}

            {secretFields.length > 0 && <SecretFieldsCard fields={secretFields} data={data} draft={draft} setDraft={setDraft} readOnly={readOnly} canReveal={capabilities.reveal} />}

            {jobsField && (
                <CronJobsCard
                    field={jobsField}
                    data={data}
                    publicValues={draft.publicValues}
                    setPublic={setPublic}
                    readOnly={readOnly}
                    canRun={capabilities.run}
                />
            )}

            {!readOnly && adapter?.formActions !== false && <DetailActions dirty={page.dirty} pending={page.pending} onUndo={page.undoAll} />}
        </motion.form>
        </SectionDraftContext.Provider>
    )
}
