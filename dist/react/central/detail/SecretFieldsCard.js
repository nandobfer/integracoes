"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card.js";
import { SecretField } from "../SecretField.js";
import { revealIntegrationSecret } from "../../hooks/useIntegrations.js";
import { cardMotion, FIELD_GRID } from "./draft.js";
/** Card "Campos privados": segredos criptografados no servidor. */
export function SecretFieldsCard({ fields, data, draft, setDraft, readOnly, canReveal = false }) {
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.1 }, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "text-base", children: "Campos privados" }), _jsx(CardDescription, { children: canReveal ? "Criptografados no servidor. Clique no campo para trocar o valor; o olho mostra o valor salvo." : "Criptografados no servidor. O valor salvo não é exibido." })] }), _jsx(CardContent, { className: FIELD_GRID, children: fields.map((field) => (_jsx(SecretField, { field: field, state: data.secrets[field.key] ?? { configured: false, source: "none", unreadable: false }, action: draft.secrets[field.key], onChange: (action) => setDraft({ ...draft, secrets: { ...draft.secrets, [field.key]: action } }), disabled: readOnly, encryptionAvailable: data.encryptionKeyConfigured, onReveal: canReveal && !readOnly ? async () => (await revealIntegrationSecret(data.id, field.key)).value : undefined }, `${field.key}-${data.updatedAt ?? ""}`))) })] }) }));
}
