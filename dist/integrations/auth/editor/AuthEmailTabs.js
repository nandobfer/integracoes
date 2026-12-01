"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import Link from "next/link.js";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { cardMotion } from "../../../react/central/detail/draft.js";
import { PublicFieldsCard } from "../../../react/central/detail/PublicFieldsCard.js";
import { useIntegrationsRegistry, useTargetProps } from "../../../react/provider.js";
import { integrationsApi, unwrapApi } from "../../../react/runtime.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../react/ui/card.js";
import { effectiveSignInMethods } from "../index.js";
import { AUTH_EMAILS_ROUTE_BASE, DEFAULT_EMAIL_BRAND } from "../email-layout.js";
import { INVITE_CARDS, INVITE_UNAVAILABLE_REASONS, inviteAvailability, renderInviteEmail, resolveInviteValues, sampleInviteVars } from "../invite-shared.js";
import { SIGNUP_EMAIL_CARDS, SIGNUP_EMAIL_UNAVAILABLE_REASONS, renderSignupEmail, sampleSignupEmailVars, signupEmailAvailability } from "../signup-email-shared.js";
import { googleConfiguredInDraft } from "./AuthMethodsCard.js";
export const authEmailsStatusKey = ["integrations", "auth", "emails", "status"];
/**
 * SMTP, marca e o que o app ligou. `undefined` enquanto carrega. A rota só existe quando o app liga um dos e-mails:
 * sem ela (erro), vale "o app não liga".
 */
function useAuthEmailsStatus() {
    const query = useQuery({
        queryKey: authEmailsStatusKey,
        retry: false,
        queryFn: async () => unwrapApi((await integrationsApi().get(`/integrations/${AUTH_EMAILS_ROUTE_BASE}/status`)).data),
    });
    if (query.isError)
        return { smtpConfigured: true, brand: DEFAULT_EMAIL_BRAND, inviteConfigured: false, signupEmailConfigured: false };
    return query.data;
}
/** Aviso visível (o motivo fica na tela, não em dica) com o caminho para resolver o SMTP. */
function Notice({ id, message, smtpLink }) {
    const registry = useIntegrationsRegistry();
    const smtpPath = registry.has("smtp") ? registry.path("smtp") : null;
    return (_jsx(AnimatePresence, { initial: false, children: message && (_jsxs(motion.div, { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.2 }, role: "status", className: "flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100", "data-testid": id, children: [_jsx(AlertTriangle, { className: "mt-0.5 h-4 w-4 shrink-0", "aria-hidden": true }), _jsxs("p", { children: [message, " ", smtpLink && smtpPath && (_jsx(Link, { href: smtpPath, className: "font-medium underline", children: "Abrir a integra\u00E7\u00E3o SMTP" }))] })] }, message)) }));
}
/** Pré-visualização do e-mail do rascunho, com a marca do Tema, num iframe isolado (sem scripts). */
function EmailPreviewCard({ title, subject, html, delay, testId }) {
    return (_jsx(motion.div, { initial: cardMotion.initial, animate: cardMotion.animate, transition: { ...cardMotion.transition, delay }, "data-testid": testId, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Pr\u00E9-visualiza\u00E7\u00E3o" }), _jsx(CardDescription, { children: "Como o e-mail chega, com dados de exemplo e a cor e o logo da integra\u00E7\u00E3o Tema (logo em SVG n\u00E3o aparece nos e-mails: envie PNG no Tema)." })] }), _jsxs(CardContent, { className: "flex flex-col gap-3", children: [_jsxs("p", { className: "text-sm", children: [_jsx("span", { className: "text-muted-foreground", children: "Assunto: " }), _jsx("span", { className: "font-medium", "data-testid": `${testId}-subject`, children: subject })] }), _jsx("iframe", { title: title, sandbox: "", srcDoc: html, className: "h-[420px] w-full rounded-md border bg-white" })] })] }) }));
}
function useDraftHelpers({ data, draft, setDraft }) {
    const values = useMemo(() => ({ ...data.publicValues, ...draft.publicValues }), [data.publicValues, draft.publicValues]);
    const setPublic = (key, next) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: next } }));
    return { values, setPublic };
}
function brandOf(status) {
    return status?.brand ?? DEFAULT_EMAIL_BRAND;
}
function Cards({ props, cards, keysOf, testPrefix }) {
    const { def, data, draft, readOnly } = props;
    const { setPublic } = useDraftHelpers(props);
    return cards.map((card, index) => {
        const keys = new Set(keysOf(card.id));
        const fields = def.publicFields.filter((field) => keys.has(field.key));
        return (_jsx("div", { "data-testid": `${testPrefix}-card-${card.id}`, children: _jsx(PublicFieldsCard, { fields: fields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly, title: card.title, description: card.description, delay: 0.05 * index }) }, card.id));
    });
}
const APP_OFF_MESSAGE = "Este app não liga este e-mail: a configuração fica guardada, mas nada é enviado.";
const INVITE_CARD_DEFS = [
    { id: "convite", title: "Convite", description: "Liga o convite e define por quanto tempo o link vale. A conta criada sem senha recebe o link para definir a própria senha." },
    { id: "email", title: "E-mail", description: "Mensagem do convite, enviada pelo remetente da integração SMTP, com a cor e o logo da integração Tema." },
    { id: "textos", title: "Textos da tela", description: "O que a tela onde a pessoa define a senha mostra." },
];
/** Aba "Convite por e-mail": configuração, e-mail (com pré-visualização) e textos da tela pública. */
export function InviteTab(props) {
    const target = useTargetProps("auth.convite");
    const status = useAuthEmailsStatus();
    const { values } = useDraftHelpers(props);
    const v = resolveInviteValues(values);
    const methods = effectiveSignInMethods({ emailPasswordEnabled: values.emailPasswordEnabled !== false, googleEnabled: values.googleEnabled !== false, googleConfigured: googleConfiguredInDraft(props.data, props.draft) });
    const availability = inviteAvailability({ enabled: v.inviteEnabled, emailPasswordEnabled: methods.emailPassword, smtpConfigured: status?.smtpConfigured !== false });
    const brand = brandOf(status);
    const preview = renderInviteEmail(values, sampleInviteVars(brand.appName, v.inviteTtlHours), brand);
    const message = status && !status.inviteConfigured ? APP_OFF_MESSAGE : availability.reason && availability.reason !== "disabled" ? `Convite indisponível: ${INVITE_UNAVAILABLE_REASONS[availability.reason]}` : null;
    return (_jsxs("div", { className: "flex min-w-0 flex-col gap-6", ...target, children: [_jsx(Notice, { id: "invite-unavailable", message: message, smtpLink: availability.reason === "smtp-missing" }), _jsx(Cards, { props: props, cards: INVITE_CARD_DEFS, keysOf: (id) => INVITE_CARDS[id], testPrefix: "invite" }), _jsx(EmailPreviewCard, { title: "Pr\u00E9-visualiza\u00E7\u00E3o do convite", subject: preview.subject, html: preview.html, delay: 0.15, testId: "invite-preview" })] }));
}
const SIGNUP_CARD_DEFS = [
    { id: "confirmacao", title: "Confirmação", description: "Liga o e-mail que confirma o cadastro de toda conta nova: cadastro pela tela, primeiro login com Google e conta criada pela administração com senha." },
    { id: "email", title: "E-mail", description: "Mensagem de confirmação, enviada pelo remetente da integração SMTP, com a cor e o logo da integração Tema. O link leva à tela de entrada." },
];
/** Aba "Confirmação de cadastro": liga o e-mail e configura o texto (com pré-visualização). */
export function SignupEmailTab(props) {
    const target = useTargetProps("auth.confirmacao");
    const status = useAuthEmailsStatus();
    const { values } = useDraftHelpers(props);
    const availability = signupEmailAvailability({ enabled: values.signupEmailEnabled !== false, smtpConfigured: status?.smtpConfigured !== false });
    const brand = brandOf(status);
    const preview = renderSignupEmail(values, sampleSignupEmailVars(brand.appName), brand);
    const message = status && !status.signupEmailConfigured ? APP_OFF_MESSAGE : availability.reason && availability.reason !== "disabled" ? `Confirmação indisponível: ${SIGNUP_EMAIL_UNAVAILABLE_REASONS[availability.reason]}` : null;
    return (_jsxs("div", { className: "flex min-w-0 flex-col gap-6", ...target, children: [_jsx(Notice, { id: "signup-email-unavailable", message: message, smtpLink: availability.reason === "smtp-missing" }), _jsx(Cards, { props: props, cards: SIGNUP_CARD_DEFS, keysOf: (id) => SIGNUP_EMAIL_CARDS[id], testPrefix: "signup-email" }), _jsx(EmailPreviewCard, { title: "Pr\u00E9-visualiza\u00E7\u00E3o da confirma\u00E7\u00E3o de cadastro", subject: preview.subject, html: preview.html, delay: 0.1, testId: "signup-email-preview" })] }));
}
