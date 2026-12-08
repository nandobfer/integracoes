"use client";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { findMissingConditionalField } from "../../../index.js";
import { buildIntegrationUpdateSchema } from "../../../core/schemas.js";
import { integrationErrorMessage, useUpdateIntegration } from "../../hooks/useIntegrations.js";
import { buildIntegrationPatch, draftFrom } from "./draft.js";
/**
 * Rascunho do formulário de uma integração: alterações, validação (o mesmo schema do servidor e o campo obrigatório do
 * modo escolhido), gravação com toast e desfazer. Usado pela página da integração e pelas integrações hospedadas como
 * aba de outra página (`HostedIntegrationPanel`).
 */
export function useIntegrationDraft(id, def, data) {
    const mutation = useUpdateIntegration(id);
    const [draft, setDraft] = useState(() => draftFrom(data));
    const patch = useMemo(() => buildIntegrationPatch(def.publicFields, data, draft), [data, def.publicFields, draft]);
    const dirty = Object.keys(patch).length > 0;
    const save = async () => {
        const parsed = buildIntegrationUpdateSchema(def).safeParse(patch);
        if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message ?? "Revise os campos destacados");
            return false;
        }
        // Mesma regra do servidor: o modo escolhido exige o próprio campo obrigatório.
        const missing = findMissingConditionalField(def.publicFields, draft.publicValues, Object.keys(patch.publicValues ?? {}));
        if (missing) {
            toast.error(`${missing.label}: preenchimento obrigatório`);
            return false;
        }
        try {
            const saved = await mutation.mutateAsync(patch);
            setDraft(draftFrom(saved));
            toast.success(`${def.name} salva`);
            return true;
        }
        catch (error) {
            toast.error(integrationErrorMessage(error, "Não foi possível salvar a integração"));
            return false;
        }
    };
    return { draft, setDraft, dirty, pending: mutation.isPending, save, undo: () => setDraft(draftFrom(data)) };
}
