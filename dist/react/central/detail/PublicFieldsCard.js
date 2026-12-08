"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card.js";
import { isPublicFieldVisible } from "../../../index.js";
import { PublicField } from "../PublicField.js";
import { TokenField } from "../TokenField.js";
import { cardMotion, FIELD_GRID } from "./draft.js";
/** Descrição padrão do card "Campos públicos" (o skeleton das abas hospedadas reserva o mesmo texto). */
export const PUBLIC_FIELDS_DESCRIPTION = "Salvos em texto simples; visíveis para quem acessa esta integração.";
/** Entrada/saída dos campos condicionais (ex.: Cluster ↔ URL ao trocar a "Conexão" do Pusher). */
const conditionalFieldMotion = {
    initial: { opacity: 0, y: -6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -6 },
    transition: { duration: 0.2, ease: "easeOut" },
};
/**
 * Card "Campos públicos": campos em texto simples (tokens com campo próprio). Campos com
 * `visibleWhen` só aparecem quando a condição vale no rascunho; o valor escondido é preservado.
 */
export function PublicFieldsCard({ fields, data, publicValues, setPublic, readOnly, title = "Campos públicos", description = PUBLIC_FIELDS_DESCRIPTION, target, delay = 0.05 }) {
    const visibleFields = fields.filter((field) => isPublicFieldVisible(field, fields, publicValues));
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay }, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "text-base", children: title }), _jsx(CardDescription, { children: description })] }), _jsx(CardContent, { className: FIELD_GRID, children: _jsx(AnimatePresence, { initial: false, children: visibleFields.map((field) => (_jsx(motion.div, { ...conditionalFieldMotion, children: field.kind === "token" ? (_jsx(TokenField, { field: field, value: String(publicValues[field.key] ?? ""), onChange: (value) => setPublic(field.key, value), disabled: readOnly, hasSavedValue: Boolean(data.publicValues[field.key]) })) : (_jsx(PublicField, { field: field, value: publicValues[field.key] ?? "", onChange: (value) => setPublic(field.key, value), disabled: readOnly })) }, field.key))) }) })] }) }));
}
