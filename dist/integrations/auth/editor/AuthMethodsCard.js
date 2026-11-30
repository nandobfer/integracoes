"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { cardMotion } from "../../../react/central/detail/draft.js";
import { useTargetProps } from "../../../react/provider.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../react/ui/card.js";
import { Switch } from "../../../react/ui/switch.js";
import { effectiveSignInMethods } from "../index.js";
const hint = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.18 } };
/** Credenciais do Google no rascunho (o segredo pode estar sendo trocado ou limpo). */
export function googleConfiguredInDraft(data, draft) {
    const clientId = String(draft.publicValues.clientId ?? data.publicValues.clientId ?? "").trim();
    const secret = draft.secrets.clientSecret;
    const secretSet = secret?.action === "set" ? Boolean(secret.value.trim()) : secret?.action === "clear" ? false : Boolean(data.secrets.clientSecret?.configured);
    return Boolean(clientId && secretSet);
}
/**
 * "Provedores de entrada": um interruptor por provedor, com o que a tela de entrada mostra depois de salvar. Ao menos um
 * método fica ligado: sem o Google utilizável, e-mail e senha fica travado ligado.
 */
export function AuthMethodsCard({ data, draft, setDraft, readOnly, onOpenGoogle }) {
    const target = useTargetProps("auth.provedores");
    const value = (key) => draft.publicValues[key] ?? data.publicValues[key];
    const googleConfigured = googleConfiguredInDraft(data, draft);
    const emailOn = value("emailPasswordEnabled") !== false;
    const googleOn = value("googleEnabled") !== false;
    const methods = effectiveSignInMethods({ emailPasswordEnabled: emailOn, googleEnabled: googleOn, googleConfigured });
    const emailLocked = !methods.google;
    const set = (key, checked) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: checked } }));
    return (_jsx(motion.div, { ...cardMotion, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Provedores de entrada" }), _jsx(CardDescription, { children: "O que a tela de entrada mostra com a configura\u00E7\u00E3o abaixo (depois de salvar)." })] }), _jsx(CardContent, { children: _jsxs("ul", { className: "divide-y", children: [_jsxs("li", { className: "flex flex-col gap-1 py-3", children: [_jsxs("div", { className: "flex items-center justify-between gap-4", children: [_jsx("span", { className: "font-medium", id: "auth-provider-email", children: "E-mail e senha" }), _jsx(Switch, { "aria-labelledby": "auth-provider-email", "aria-describedby": emailLocked ? "auth-provider-email-hint" : undefined, checked: methods.emailPassword, disabled: readOnly || emailLocked, onCheckedChange: (checked) => set("emailPasswordEnabled", checked) })] }), _jsx(AnimatePresence, { initial: false, children: emailLocked && (_jsx(motion.p, { ...hint, id: "auth-provider-email-hint", className: "overflow-hidden text-sm text-muted-foreground", children: "Fica ligado enquanto o Google n\u00E3o estiver utiliz\u00E1vel: ao menos um m\u00E9todo de entrada precisa continuar ligado." }, "email-locked")) })] }), _jsxs("li", { className: "flex flex-col gap-1 py-3", children: [_jsxs("div", { className: "flex items-center justify-between gap-4", children: [_jsx("span", { className: "font-medium", id: "auth-provider-google", children: "Google" }), _jsx(Switch, { "aria-labelledby": "auth-provider-google", "aria-describedby": googleOn && !googleConfigured ? "auth-provider-google-hint" : undefined, checked: googleOn, disabled: readOnly, onCheckedChange: (checked) => set("googleEnabled", checked) })] }), _jsx(AnimatePresence, { initial: false, children: googleOn && !googleConfigured && (_jsxs(motion.p, { ...hint, id: "auth-provider-google-hint", className: "overflow-hidden text-sm text-muted-foreground", children: ["Sem Client ID e Client secret, a tela de entrada n\u00E3o mostra o Google.", " ", onOpenGoogle && (_jsx("button", { type: "button", className: "font-medium text-primary hover:underline focus-visible:underline focus-visible:outline-none", onClick: onOpenGoogle, children: "Configure na aba Google" }))] }, "google-hint")) })] })] }) })] }) }));
}
