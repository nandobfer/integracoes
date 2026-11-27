"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { Bug } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card.js";
import { Label } from "../../ui/label.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select.js";
import { Switch } from "../../ui/switch.js";
import { INTEGRATION_ENVIRONMENT_LABELS } from "../../../index.js";
import { cardMotion, FIELD_GRID } from "./draft.js";
/** Card "Geral": ambiente e modo debug. */
export function GeneralCard({ draft, setDraft, readOnly }) {
    return (_jsx(motion.div, { ...cardMotion, children: _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsx(CardTitle, { className: "text-base", children: "Geral" }) }), _jsxs(CardContent, { className: FIELD_GRID, children: [_jsxs("div", { className: "space-y-1.5", children: [_jsx(Label, { children: "Ambiente" }), _jsxs(Select, { value: draft.environment, onValueChange: (environment) => setDraft({ ...draft, environment: environment }), disabled: readOnly, children: [_jsx(SelectTrigger, { "aria-label": "Ambiente", children: _jsx(SelectValue, {}) }), _jsx(SelectContent, { children: Object.keys(INTEGRATION_ENVIRONMENT_LABELS).map((env) => (_jsx(SelectItem, { value: env, children: INTEGRATION_ENVIRONMENT_LABELS[env] }, env))) })] })] }), _jsxs("div", { className: "space-y-1.5", children: [_jsxs(Label, { className: "flex items-center gap-1.5", children: [_jsx(Bug, { className: "h-3.5 w-3.5 text-amber-600" }), " Modo debug"] }), _jsxs("div", { className: "flex h-10 items-center gap-3", children: [_jsx(Switch, { checked: draft.debugMode, onCheckedChange: (debugMode) => setDraft({ ...draft, debugMode }), disabled: readOnly, "aria-label": "Modo debug" }), _jsx("span", { className: "text-xs text-muted-foreground", children: "Registra chamadas, eventos e etapas (retidos por 48h)" })] })] })] })] }) }));
}
