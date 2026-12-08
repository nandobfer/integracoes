"use client"

import { useMemo, useState, type Dispatch, type SetStateAction } from "react"
import { toast } from "sonner"
import { findMissingConditionalField, type IntegrationDef, type IntegrationId } from "../../../index"
import { buildIntegrationUpdateSchema } from "../../../core/schemas"
import type { IntegrationDetailDto } from "../../../core/dto"
import { integrationErrorMessage, useUpdateIntegration } from "../../hooks/useIntegrations"
import { buildIntegrationPatch, draftFrom, type Draft } from "./draft"

export interface IntegrationDraftState {
    draft: Draft
    setDraft: Dispatch<SetStateAction<Draft>>
    dirty: boolean
    pending: boolean
    /** Salva o rascunho; `true` se salvou. */
    save: () => Promise<boolean>
    undo: () => void
}

/**
 * Rascunho do formulário de uma integração: alterações, validação (o mesmo schema do servidor e o campo obrigatório do
 * modo escolhido), gravação com toast e desfazer. Usado pela página da integração e pelas integrações hospedadas como
 * aba de outra página (`HostedIntegrationPanel`).
 */
export function useIntegrationDraft(id: IntegrationId, def: IntegrationDef, data: IntegrationDetailDto): IntegrationDraftState {
    const mutation = useUpdateIntegration(id)
    const [draft, setDraft] = useState<Draft>(() => draftFrom(data))
    const patch = useMemo(() => buildIntegrationPatch(def.publicFields, data, draft), [data, def.publicFields, draft])
    const dirty = Object.keys(patch).length > 0

    const save = async (): Promise<boolean> => {
        const parsed = buildIntegrationUpdateSchema(def).safeParse(patch)
        if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message ?? "Revise os campos destacados")
            return false
        }
        // Mesma regra do servidor: o modo escolhido exige o próprio campo obrigatório.
        const missing = findMissingConditionalField(def.publicFields, draft.publicValues, Object.keys(patch.publicValues ?? {}))
        if (missing) {
            toast.error(`${missing.label}: preenchimento obrigatório`)
            return false
        }
        try {
            const saved = await mutation.mutateAsync(patch)
            setDraft(draftFrom(saved))
            toast.success(`${def.name} salva`)
            return true
        } catch (error) {
            toast.error(integrationErrorMessage(error, "Não foi possível salvar a integração"))
            return false
        }
    }

    return { draft, setDraft, dirty, pending: mutation.isPending, save, undo: () => setDraft(draftFrom(data)) }
}
