"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { KeyRound, MailCheck, MailPlus, Settings2, ShieldQuestion } from "lucide-react";
import { ApiDocsCard } from "../../../react/central/detail/ApiDocsCard.js";
import { DetailActions } from "../../../react/central/detail/DetailActions.js";
import { DetailHeader } from "../../../react/central/detail/DetailHeader.js";
import { hasApiDocs } from "../../../react/central/detail/EditorForm.js";
import { PublicFieldsCard } from "../../../react/central/detail/PublicFieldsCard.js";
import { IntegrationTabs } from "../../../react/central/tabs/IntegrationTabs.js";
import { useIntegrationTab } from "../../../react/central/tabs/useIntegrationTab.js";
import { useTargetProps } from "../../../react/provider.js";
import { AUTH_TAB_FIELDS, AUTH_TABS } from "../index.js";
import { InviteTab, SignupEmailTab } from "./AuthEmailTabs.js";
import { AuthMethodsCard } from "./AuthMethodsCard.js";
import { GoogleTab } from "./GoogleTab.js";
import { PasswordResetTab } from "./PasswordResetTab.js";
const ICONS = { geral: Settings2, google: KeyRound, recuperacao: ShieldQuestion, convite: MailPlus, confirmacao: MailCheck };
const TABS = AUTH_TABS.map((tab) => ({ ...tab, icon: ICONS[tab.id] }));
const TAB_IDS = AUTH_TABS.map((tab) => tab.id);
const SESSION_KEYS = new Set(["sessionMaxAgeDays", "sessionUpdateAgeDays"]);
/** Aba "Geral": os provedores de entrada (interruptores) e a duração da sessão. */
function GeneralTab(props) {
    const { def, data, draft, setDraft, readOnly, dirty, capabilities, onExplore, onOpenGoogle } = props;
    const target = useTargetProps("auth.sessao");
    const sessionFields = def.publicFields.filter((field) => SESSION_KEYS.has(field.key) && AUTH_TAB_FIELDS.geral.includes(field.key));
    const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
    return (_jsxs(_Fragment, { children: [hasApiDocs(def) && _jsx(ApiDocsCard, { data: data, draft: draft, setDraft: setDraft, dirty: dirty, readOnly: readOnly, canExplore: capabilities.explore, onExplore: onExplore ?? (() => undefined) }), _jsx(AuthMethodsCard, { data: data, draft: draft, setDraft: setDraft, readOnly: readOnly, onOpenGoogle: onOpenGoogle }), sessionFields.length > 0 && (_jsx(PublicFieldsCard, { fields: sessionFields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly, title: "Sess\u00E3o", description: "Por quanto tempo a pessoa continua logada e de quanto em quanto tempo a sess\u00E3o em uso \u00E9 renovada.", target: target, delay: 0.1 }))] }));
}
/**
 * Editor da Autenticação em abas: Geral (provedores de entrada e sessão), Google (credenciais OAuth e redirecionamento)
 * Esqueci minha senha (toda a configuração da recuperação), Convite por e-mail e Confirmação de cadastro (e-mails com
 * pré-visualização na marca do Tema). Um único rascunho, salvo pelo rodapé de cada aba; trocar
 * de aba com alterações não salvas pede descarte.
 */
export function AuthEditorForm(props) {
    const { def, data, dirty, readOnly, pending, onSave, onUndo } = props;
    const { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard } = useIntegrationTab(TAB_IDS, "geral", dirty, onUndo);
    return (_jsxs(motion.div, { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: "easeOut" }, className: "flex min-w-0 flex-col gap-6", children: [_jsx(DetailHeader, { def: def, data: data, hasAnySecret: def.secretFields.length > 0 }), _jsx(IntegrationTabs, { tabs: TABS, active: tab, onSelect: requestTab, pendingTab: pendingTab, onConfirmDiscard: confirmDiscard, onCancelDiscard: cancelDiscard, label: "Se\u00E7\u00F5es da Autentica\u00E7\u00E3o", children: _jsxs("form", { className: "flex min-w-0 flex-col gap-6", onSubmit: (event) => {
                        event.preventDefault();
                        if (dirty && !readOnly)
                            void onSave();
                    }, children: [tab === "geral" && _jsx(GeneralTab, { ...props, onOpenGoogle: () => requestTab("google") }), tab === "google" && _jsx(GoogleTab, { ...props }), tab === "recuperacao" && _jsx(PasswordResetTab, { ...props }), tab === "convite" && _jsx(InviteTab, { ...props }), tab === "confirmacao" && _jsx(SignupEmailTab, { ...props }), !readOnly && _jsx(DetailActions, { dirty: dirty, pending: pending, onUndo: onUndo })] }) })] }, "form"));
}
