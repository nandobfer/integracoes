"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { isCardManagedField } from "../../../index.js";
import { useClientAdapter } from "../../provider.js";
import { ApiDocsCard } from "./ApiDocsCard.js";
import { CronJobsCard } from "./CronJobsCard.js";
import { DetailActions } from "./DetailActions.js";
import { DetailHeader } from "./DetailHeader.js";
import { PublicFieldsCard } from "./PublicFieldsCard.js";
import { SecretFieldsCard } from "./SecretFieldsCard.js";
import { SectionDraftContext, useSectionDraftHost } from "./section-draft.js";
/**
 * A integração tem API para documentar: `apiDocs: false` nunca (ex.: Tema, SMTP, sem API); senão, sem permissões
 * declaradas (Opex) sempre e, com permissões, só quando declara a chave de explorar.
 */
export function hasApiDocs(def) {
    if (def.apiDocs === false)
        return false;
    return !def.permissions || Boolean(def.permissions.explore);
}
/** Formulário de configuração da integração (coluna da esquerda). */
export function EditorForm(props) {
    const { def, data, draft, setDraft, onExplore, readOnly, capabilities } = props;
    // Um card com rascunho próprio (ex.: Planos) entra no mesmo rodapé "Desfazer"/"Salvar".
    const page = useSectionDraftHost(props);
    const adapter = useClientAdapter(def);
    const Cards = adapter?.cards;
    const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
    const secretFields = def.secretFields.filter((field) => !isCardManagedField(field));
    const regularFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group);
    const jobsField = def.publicFields.find((field) => field.kind === "cron-jobs");
    return (_jsx(SectionDraftContext.Provider, { value: page.context, children: _jsxs(motion.form, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", onSubmit: (event) => {
                event.preventDefault();
                if (page.dirty && !readOnly)
                    void page.saveAll();
            }, children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: def.secretFields.length > 0 }), hasApiDocs(def) && (_jsx(ApiDocsCard, { data: data, draft: draft, setDraft: setDraft, dirty: props.dirty, readOnly: readOnly, canExplore: capabilities.explore, onExplore: onExplore ?? (() => undefined) })), Cards && _jsx(Cards, { ...props, dirty: page.dirty, pending: page.pending, onUndo: page.undoAll }), regularFields.length > 0 && (_jsx(PublicFieldsCard, { fields: regularFields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly })), secretFields.length > 0 && _jsx(SecretFieldsCard, { fields: secretFields, data: data, draft: draft, setDraft: setDraft, readOnly: readOnly, canReveal: capabilities.reveal }), jobsField && (_jsx(CronJobsCard, { field: jobsField, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly, canRun: capabilities.run })), !readOnly && adapter?.formActions !== false && _jsx(DetailActions, { dirty: page.dirty, pending: page.pending, onUndo: page.undoAll })] }, "form") }));
}
