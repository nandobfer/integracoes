"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { defineIntegrationClient } from "../../react/adapter.js";
import { cardMotion } from "../../react/central/detail/draft.js";
import { useTargetProps } from "../../react/provider.js";
import { Badge } from "../../react/ui/badge.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card.js";
import { AUTH_INTEGRATION_ID, effectiveSignInMethods } from "./index.js";
/**
 * "Provedores de entrada" na Autenticação: como a tela de entrada fica com os interruptores e as credenciais do
 * rascunho. Ao menos um método fica ligado: sem o Google utilizável, e-mail e senha não desligam.
 */
export function AuthMethodsCard({ data, draft }) {
    const target = useTargetProps("auth.provedores");
    const value = (key) => draft.publicValues[key] ?? data.publicValues[key];
    const clientId = String(value("clientId") ?? "").trim();
    const secret = draft.secrets.clientSecret;
    const secretSet = secret?.action === "set" ? Boolean(secret.value.trim()) : secret?.action === "clear" ? false : Boolean(data.secrets.clientSecret?.configured);
    const methods = effectiveSignInMethods({ emailPasswordEnabled: value("emailPasswordEnabled") !== false, googleEnabled: value("googleEnabled") !== false, googleConfigured: Boolean(clientId && secretSet) });
    const googleState = value("googleEnabled") === false ? "Desligado" : methods.google ? "Ativo" : "Não configurado";
    return (_jsx(motion.div, { ...cardMotion, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Provedores de entrada" }), _jsx(CardDescription, { children: "O que a tela de entrada mostra com a configura\u00E7\u00E3o abaixo (depois de salvar)." })] }), _jsx(CardContent, { children: _jsxs("ul", { className: "divide-y", children: [_jsxs("li", { className: "flex items-center justify-between gap-4 py-3", children: [_jsx("span", { className: "font-medium", children: "E-mail e senha" }), _jsx(Badge, { variant: methods.emailPassword ? "success" : "secondary", children: methods.emailPassword ? "Ativo" : "Desligado" })] }), _jsxs("li", { className: "flex items-center justify-between gap-4 py-3", children: [_jsx("span", { className: "font-medium", children: "Google" }), _jsx(Badge, { variant: methods.google ? "success" : googleState === "Desligado" ? "secondary" : "warning", children: googleState })] })] }) })] }) }));
}
/** Adaptador de cliente: o card "Provedores de entrada" no editor padrão. */
export function authClient() {
    return defineIntegrationClient({ id: AUTH_INTEGRATION_ID, cards: ({ data, draft }) => _jsx(AuthMethodsCard, { data: data, draft: draft }) });
}
