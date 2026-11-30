"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Link from "next/link.js";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PublicFieldsCard } from "../../../react/central/detail/PublicFieldsCard.js";
import { useIntegrationsRegistry, useTargetProps } from "../../../react/provider.js";
import { integrationsApi, unwrapApi } from "../../../react/runtime.js";
import { effectiveSignInMethods } from "../index.js";
import { PASSWORD_RESET_CARDS, PASSWORD_RESET_ROUTE_BASE, PASSWORD_RESET_UNAVAILABLE_REASONS, passwordResetAvailability } from "../password-reset-shared.js";
import { googleConfiguredInDraft } from "./AuthMethodsCard.js";
export const passwordResetSmtpKey = ["integrations", "auth", "password-reset", "smtp"];
/** O SMTP da central tem host? `undefined` enquanto carrega ou quando a rota não responde. */
function useSmtpConfigured() {
    const query = useQuery({
        queryKey: passwordResetSmtpKey,
        retry: false,
        queryFn: async () => unwrapApi((await integrationsApi().get(`/integrations/${PASSWORD_RESET_ROUTE_BASE}/smtp`)).data),
    });
    return query.data?.configured;
}
const CARDS = [
    { id: "recuperacao", title: "Recuperação", description: "Liga o fluxo, define por quanto tempo o link vale e o que acontece com as sessões abertas." },
    { id: "limites", title: "Limites", description: "Quantos pedidos de link são aceitos por hora. Acima do limite, a tela responde igual e nenhum e-mail sai." },
    { id: "email", title: "E-mail", description: "Mensagem enviada com o link, pelo remetente da integração SMTP." },
    { id: "textos", title: "Textos das telas", description: "O que as telas de pedido e de nova senha mostram." },
];
/** Aviso de recuperação indisponível com a configuração do rascunho (e o caminho para resolver o SMTP). */
function AvailabilityNotice({ reason }) {
    const registry = useIntegrationsRegistry();
    const smtpPath = registry.has("smtp") ? registry.path("smtp") : null;
    return (_jsx(AnimatePresence, { initial: false, children: reason && reason !== "disabled" && (_jsxs(motion.div, { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.2 }, role: "status", className: "flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100", "data-testid": "password-reset-unavailable", children: [_jsx(AlertTriangle, { className: "mt-0.5 h-4 w-4 shrink-0", "aria-hidden": true }), _jsxs("p", { children: ["Recupera\u00E7\u00E3o indispon\u00EDvel: ", PASSWORD_RESET_UNAVAILABLE_REASONS[reason], " ", reason === "smtp-missing" && smtpPath && (_jsx(Link, { href: smtpPath, className: "font-medium underline", children: "Abrir a integra\u00E7\u00E3o SMTP" }))] })] }, reason)) }));
}
/** Aba "Esqueci minha senha": toda a configuração do fluxo de recuperação, em quatro cards. */
export function PasswordResetTab({ def, data, draft, setDraft, readOnly }) {
    const target = useTargetProps("auth.recuperacao");
    const smtpConfigured = useSmtpConfigured();
    const value = (key) => draft.publicValues[key] ?? data.publicValues[key];
    const methods = effectiveSignInMethods({ emailPasswordEnabled: value("emailPasswordEnabled") !== false, googleEnabled: value("googleEnabled") !== false, googleConfigured: googleConfiguredInDraft(data, draft) });
    const availability = passwordResetAvailability({ enabled: value("passwordResetEnabled") !== false, emailPasswordEnabled: methods.emailPassword, smtpConfigured: smtpConfigured !== false });
    const setPublic = (key, next) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: next } }));
    return (_jsxs("div", { className: "flex min-w-0 flex-col gap-6", ...target, children: [_jsx(AvailabilityNotice, { reason: availability.reason }), CARDS.map((card, index) => {
                const keys = new Set(PASSWORD_RESET_CARDS[card.id]);
                const fields = def.publicFields.filter((field) => keys.has(field.key));
                return (_jsx("div", { "data-testid": `password-reset-card-${card.id}`, children: _jsx(PublicFieldsCard, { fields: fields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly, title: card.title, description: card.description, delay: 0.05 * index }) }, card.id));
            })] }));
}
