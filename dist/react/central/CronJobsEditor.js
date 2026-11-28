"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Fuse from "fuse.js";
import { AlertCircle, CheckCircle2, ChevronDown, Clock, Cog, Globe, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button.js";
import { RunNowButton, RunNowDialog } from "../ui/run-now-button.js";
import { Input } from "../ui/input.js";
import { Label } from "../ui/label.js";
import { Switch } from "../ui/switch.js";
import { cn } from "../lib/utils.js";
import { formatLogTimestamp } from "../../core/log-format.js";
import { integrationErrorMessage, useRunCronJob } from "../hooks/useIntegrations.js";
import { CronJobExtraFields } from "./CronJobExtraFields.js";
import { ScheduleEditor } from "./ScheduleEditor.js";
import { useBrasiliaMinutes } from "./ScheduleWindowFields.js";
import { isOutsideWindowAt } from "../../core/schedule.js";
/** Motivo para "Executar agora" estar indisponível, ou `null` quando pode executar. */
export function runNowBlockReason(job, savedJobs, canRun, running) {
    if (!canRun)
        return "Sem permissão para executar rotinas";
    if (running)
        return "A rotina já está em execução";
    const saved = savedJobs.find((candidate) => candidate.id === job.id);
    if (!saved || JSON.stringify(saved) !== JSON.stringify(job))
        return "Salve as alterações antes de executar";
    return null;
}
function slugify(text) {
    return text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);
}
function formatDate(iso) {
    return iso ? formatLogTimestamp(iso).slice(0, 16) : "—";
}
function JobStatus({ state, enabled, manualRunning }) {
    if (state?.running || manualRunning) {
        return (_jsxs("span", { className: "flex items-center gap-1 text-xs text-sky-600", children: [_jsx(Loader2, { className: "h-3.5 w-3.5 animate-spin" }), " Executando"] }));
    }
    if (!enabled) {
        return (_jsxs("span", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", children: ["Desativada", state?.lastRunAt && _jsx(LastRun, { state: state })] }));
    }
    return (_jsxs("span", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", children: [_jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Clock, { className: "h-3.5 w-3.5" }), " Pr\u00F3xima: ", formatDate(state?.nextRunAt)] }), state?.lastRunAt && _jsx(LastRun, { state: state })] }));
}
/** "Fora da janela": rotina ligada, com janela, e o relógio de Brasília da tela fora dela (só depois da montagem). */
function OutsideWindowBadge({ job }) {
    const minutes = useBrasiliaMinutes();
    const range = job.schedule.window;
    const outside = job.enabled && minutes !== null && isOutsideWindowAt(job.schedule, minutes);
    return (_jsx(AnimatePresence, { initial: false, children: outside && range && (_jsx(motion.span, { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.9 }, transition: { duration: 0.15 }, "data-testid": "cron-outside-window", title: `Fora da janela (${range.start} às ${range.end}): a rotina volta a executar na próxima abertura.`, className: "shrink-0 rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground", children: "Fora da janela" }, "outside")) }));
}
function LastRun({ state }) {
    return (_jsxs("span", { className: cn("flex items-center gap-1", state.lastStatus === "error" ? "text-destructive" : "text-emerald-600"), title: state.lastError ?? undefined, children: [state.lastStatus === "error" ? _jsx(AlertCircle, { className: "h-3.5 w-3.5" }) : _jsx(CheckCircle2, { className: "h-3.5 w-3.5" }), "\u00DAltima: ", formatDate(state.lastRunAt), state.lastDurationMs != null && ` · ${state.lastDurationMs} ms`] }));
}
/**
 * Lista das rotinas do agendador. Rotinas HTTP chamam uma rota da própria aplicação; rotinas
 * internas (ex.: verificação de status) só têm agendamento e podem ser desativadas.
 *
 * Cada rotina nasce **recolhida** — cabeçalho com nome, "Executar agora" e o switch de status, além
 * da linha com a próxima e a última execução. Ao expandir, aparecem os campos de configuração. A
 * busca filtra a exibição sem mexer no rascunho: editar/excluir agem sobre a rotina original.
 */
export function CronJobsEditor({ value, onChange, states = [], disabled, savedJobs = [], canRun = false, hiddenJobIds }) {
    const stateById = new Map(states.map((state) => [state.jobId, state]));
    const runJob = useRunCronJob();
    const [confirmJob, setConfirmJob] = useState(null);
    const [runningJobId, setRunningJobId] = useState(null);
    const [expanded, setExpanded] = useState(() => new Set());
    const [term, setTerm] = useState("");
    const shown = useMemo(() => (hiddenJobIds?.size ? value.filter((job) => !hiddenJobIds.has(job.id)) : value), [hiddenJobIds, value]);
    const fuse = useMemo(() => new Fuse(shown, { keys: ["label", "id", "path"], threshold: 0.35, ignoreLocation: true }), [shown]);
    const visible = term.trim() ? fuse.search(term.trim()).map((result) => result.item) : shown;
    const executeNow = async (job) => {
        setConfirmJob(null);
        setRunningJobId(job.id);
        try {
            const result = await runJob.mutateAsync(job.id);
            if (result.ok)
                toast.success(`"${job.label}" executada (${result.message}, ${result.durationMs} ms)`);
            else
                toast.error(`"${job.label}" falhou: ${result.message}`);
        }
        catch (error) {
            toast.error(integrationErrorMessage(error, `Não foi possível executar "${job.label}"`));
        }
        finally {
            setRunningJobId(null);
        }
    };
    // Identidade por referência: editar/excluir age na rotina certa mesmo com a lista filtrada.
    const updateJob = (job, patch) => onChange(value.map((candidate) => (candidate === job ? { ...candidate, ...patch } : candidate)));
    const removeJob = (job) => onChange(value.filter((candidate) => candidate !== job));
    const toggleExpanded = (id) => setExpanded((prev) => {
        const next = new Set(prev);
        if (next.has(id))
            next.delete(id);
        else
            next.add(id);
        return next;
    });
    const addJob = () => {
        let id = "nova-rotina";
        for (let n = 2; value.some((job) => job.id === id); n++)
            id = `nova-rotina-${n}`;
        setExpanded((prev) => new Set(prev).add(id));
        onChange([
            ...value,
            { id, label: "Nova rotina", kind: "http", path: "/api/routines/run", schedule: { type: "daily", time: "00:00" }, enabled: false },
        ]);
    };
    return (_jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground", "aria-hidden": true }), _jsx(Input, { value: term, onChange: (event) => setTerm(event.target.value), placeholder: "Buscar rotina", "aria-label": "Buscar rotina", className: "pl-9" })] }), visible.length === 0 ? (_jsx("p", { className: "rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground", children: "Nenhuma rotina encontrada" })) : (_jsx(AnimatePresence, { initial: false, children: visible.map((job) => {
                    const isOpen = expanded.has(job.id);
                    const isNew = !stateById.has(job.id) && job.id.startsWith("nova-rotina");
                    return (_jsxs(motion.div, { layout: true, initial: { opacity: 0, y: -8, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, height: 0, marginTop: 0, scale: 0.98 }, transition: { duration: 0.22 }, className: cn("rounded-lg border p-4 transition-opacity", !job.enabled && "opacity-70"), children: [_jsxs("div", { className: "flex items-center gap-2", children: [job.kind === "http" ? (_jsx(Globe, { className: "h-4 w-4 shrink-0 text-sky-600", "aria-hidden": true })) : (_jsx(Cog, { className: "h-4 w-4 shrink-0 text-violet-600", "aria-hidden": true })), _jsxs("button", { type: "button", onClick: () => toggleExpanded(job.id), "aria-expanded": isOpen, className: "flex min-w-0 flex-1 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary", children: [_jsx("span", { className: "truncate font-medium", children: job.label }), _jsx(OutsideWindowBadge, { job: job }), _jsx(ChevronDown, { className: cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180"), "aria-hidden": true })] }), _jsx(RunNowButton, { label: job.label, pending: runningJobId === job.id, blockReason: runNowBlockReason(job, savedJobs, canRun, Boolean(stateById.get(job.id)?.running)), onClick: () => setConfirmJob(job) }), _jsx(Switch, { checked: job.enabled, onCheckedChange: (enabled) => updateJob(job, { enabled }), disabled: disabled, "aria-label": `Ativar ${job.label}` })] }), _jsx("div", { className: "mt-2 pl-6", children: _jsx(JobStatus, { state: stateById.get(job.id), enabled: job.enabled, manualRunning: runningJobId === job.id }) }), _jsx(AnimatePresence, { initial: false, children: isOpen && (_jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.2, ease: "easeOut" }, className: "overflow-hidden", children: _jsxs("div", { className: "space-y-4 pt-4", children: [job.kind === "http" && (_jsxs("div", { className: "space-y-1.5", children: [_jsx(Label, { htmlFor: `cron-name-${job.id}`, className: "text-xs", children: "Nome" }), _jsx(Input, { id: `cron-name-${job.id}`, "aria-label": "Nome da rotina", value: job.label, onChange: (event) => {
                                                            const label = event.target.value;
                                                            if (isNew) {
                                                                const nextId = slugify(label) || job.id;
                                                                setExpanded((prev) => {
                                                                    const next = new Set(prev);
                                                                    next.delete(job.id);
                                                                    next.add(nextId);
                                                                    return next;
                                                                });
                                                                updateJob(job, { label, id: nextId });
                                                            }
                                                            else {
                                                                updateJob(job, { label });
                                                            }
                                                        }, disabled: disabled, className: "font-medium" })] })), job.kind === "http" && (_jsxs("div", { className: "space-y-1.5", children: [_jsx(Label, { htmlFor: `cron-path-${job.id}`, className: "text-xs", children: "Caminho" }), _jsx(Input, { id: `cron-path-${job.id}`, value: job.path ?? "", onChange: (event) => updateJob(job, { path: event.target.value }), placeholder: "/api/routines/...", className: "font-mono text-xs", disabled: disabled })] })), _jsx(ScheduleEditor, { value: job.schedule, onChange: (schedule) => updateJob(job, { schedule }), disabled: disabled, allowSeconds: true }), _jsx(CronJobExtraFields, { job: job, onChange: (patch) => updateJob(job, patch), disabled: disabled }), job.kind === "http" && (_jsx("div", { className: "flex justify-end", children: _jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "gap-1.5 text-destructive hover:text-destructive", onClick: () => removeJob(job), disabled: disabled, "aria-label": `Remover ${job.label}`, children: [_jsx(Trash2, { className: "h-4 w-4" }), " Remover rotina"] }) }))] }) })) })] }, job.id));
                }) })), _jsxs(Button, { type: "button", variant: "outline", size: "sm", onClick: addJob, disabled: disabled, children: [_jsx(Plus, { className: "mr-1.5 h-4 w-4" }), " Adicionar rotina"] }), _jsx(RunNowDialog, { open: confirmJob !== null, onOpenChange: (open) => !open && setConfirmJob(null), title: _jsxs(_Fragment, { children: ["Executar \u201C", confirmJob?.label, "\u201D agora?"] }), description: "A rotina salva ser\u00E1 executada imediatamente, com os mesmos efeitos da execu\u00E7\u00E3o agendada. A pr\u00F3xima execu\u00E7\u00E3o agendada n\u00E3o muda.", onConfirm: () => confirmJob && void executeNow(confirmJob) })] }));
}
