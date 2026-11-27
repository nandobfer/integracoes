"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card.js";
import { CronJobsEditor } from "../CronJobsEditor.js";
import { cardMotion } from "./draft.js";
/** Card das rotinas agendadas (campo `cron-jobs`). */
export function CronJobsCard({ field, data, publicValues, setPublic, readOnly, canRun, hiddenJobIds }) {
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.15 }, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "text-base", children: field.label }), _jsx(CardDescription, { children: "Executadas por uma \u00FAnica inst\u00E2ncia do servidor por vez. Hor\u00E1rios de Bras\u00EDlia." })] }), _jsx(CardContent, { children: _jsx(CronJobsEditor, { value: publicValues[field.key] || [], onChange: (jobs) => setPublic(field.key, jobs), states: data.cronStates, disabled: readOnly, savedJobs: data.publicValues[field.key] ?? [], canRun: canRun, hiddenJobIds: hiddenJobIds }) })] }) }));
}
