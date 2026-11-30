"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cardMotion } from "../../../react/central/detail/draft.js";
import { PublicFieldsCard } from "../../../react/central/detail/PublicFieldsCard.js";
import { SecretFieldsCard } from "../../../react/central/detail/SecretFieldsCard.js";
import { useTargetProps } from "../../../react/provider.js";
import { Button } from "../../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../react/ui/card.js";
import { AUTH_GOOGLE_CALLBACK_PATH, AUTH_TAB_FIELDS } from "../index.js";
/** Endereço de retorno do Google neste app (origem da página aberta). */
function useCallbackUrl() {
    const [origin, setOrigin] = useState("");
    useEffect(() => setOrigin(window.location.origin), []);
    return `${origin || "<URL do app>"}${AUTH_GOOGLE_CALLBACK_PATH}`;
}
/** "Redirecionamento autorizado": o endereço a cadastrar no console do Google, com copiar. */
function CallbackCard() {
    const url = useCallbackUrl();
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            toast.success("Endereço copiado");
            setTimeout(() => setCopied(false), 1500);
        }
        catch {
            toast.error("Não foi possível copiar. Selecione o endereço e copie manualmente.");
        }
    };
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.15 }, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "text-base", children: "Redirecionamento autorizado" }), _jsx(CardDescription, { children: "Cadastre este endere\u00E7o em console.cloud.google.com \u203A APIs e servi\u00E7os \u203A Credenciais \u203A o cliente OAuth \u203A URIs de redirecionamento autorizados." })] }), _jsxs(CardContent, { className: "flex flex-col gap-2 sm:flex-row sm:items-center", children: [_jsx("code", { className: "min-w-0 flex-1 break-all rounded-md border bg-muted/40 px-3 py-2 text-sm", "data-testid": "auth-google-callback", children: url }), _jsxs(Button, { type: "button", variant: "outline", onClick: () => void copy(), "aria-label": "Copiar o endere\u00E7o de redirecionamento", children: [copied ? _jsx(Check, { className: "mr-2 h-4 w-4" }) : _jsx(Copy, { className: "mr-2 h-4 w-4" }), copied ? "Copiado" : "Copiar"] })] })] }) }));
}
/** Aba "Google": Client ID, Client secret e o redirecionamento a cadastrar no Google. */
export function GoogleTab({ def, data, draft, setDraft, readOnly, capabilities }) {
    const target = useTargetProps("auth.google");
    const keys = new Set(AUTH_TAB_FIELDS.google);
    const publicFields = def.publicFields.filter((field) => keys.has(field.key));
    const secretFields = def.secretFields.filter((field) => keys.has(field.key));
    const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
    return (_jsxs(_Fragment, { children: [publicFields.length > 0 && (_jsx(PublicFieldsCard, { fields: publicFields, data: data, publicValues: draft.publicValues, setPublic: setPublic, readOnly: readOnly, title: "Credenciais OAuth do Google", description: 'O cliente OAuth 2.0 do tipo "Aplicativo da Web". Sem Client ID e Client secret, a tela de entrada n\u00E3o mostra o Google.', target: target })), secretFields.length > 0 && _jsx(SecretFieldsCard, { fields: secretFields, data: data, draft: draft, setDraft: setDraft, readOnly: readOnly, canReveal: capabilities.reveal }), _jsx(CallbackCard, {})] }));
}
