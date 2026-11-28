"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card.js";
import { SwaggerDocsField } from "../SwaggerDocsField.js";
import { cardMotion } from "./draft.js";
/** Card "Documentação da API": URL do Swagger e entrada para o explorador. */
export function ApiDocsCard({ data, draft, setDraft, dirty, readOnly, canExplore = true, onExplore }) {
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.03 }, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "text-base", children: "Documenta\u00E7\u00E3o da API" }), _jsx(CardDescription, { children: data.explorerAuth
                                ? `O explorador autentica as chamadas no servidor: ${data.explorerAuth}.`
                                : "Sem autenticação automática: o explorador chama a API sem credenciais." })] }), _jsx(CardContent, { children: _jsx(SwaggerDocsField, { value: draft.swaggerUrl, onChange: (swaggerUrl) => setDraft((prev) => ({ ...prev, swaggerUrl })), savedUrl: data.swaggerUrl, dirty: dirty, canExplore: canExplore, disabled: readOnly, managed: data.swaggerUrlManaged === true, onExplore: onExplore }) })] }) }));
}
