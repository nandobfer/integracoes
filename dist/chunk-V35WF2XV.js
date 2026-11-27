"use client";
import {
  RunNowButton,
  RunNowDialog
} from "./chunk-5P5NM2S7.js";
import {
  ScheduleEditor
} from "./chunk-C47XYSK4.js";
import {
  CronJobExtraFields
} from "./chunk-CPRCUSAS.js";
import {
  Switch
} from "./chunk-OHUTAFYH.js";
import {
  Label
} from "./chunk-O6BIWLBV.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  integrationErrorMessage,
  useRunCronJob
} from "./chunk-G3VHPUDQ.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/CronJobsEditor.tsx
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Fuse from "fuse.js";
import { AlertCircle, CheckCircle2, ChevronDown, Clock, Cog, Globe, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatLogTimestamp } from "@nandobfer/integracoes/modules/core/log-format";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function runNowBlockReason(job, savedJobs, canRun, running) {
  if (!canRun) return "Sem permiss\xE3o para executar rotinas";
  if (running) return "A rotina j\xE1 est\xE1 em execu\xE7\xE3o";
  const saved = savedJobs.find((candidate) => candidate.id === job.id);
  if (!saved || JSON.stringify(saved) !== JSON.stringify(job)) return "Salve as altera\xE7\xF5es antes de executar";
  return null;
}
function slugify(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}
function formatDate(iso) {
  return iso ? formatLogTimestamp(iso).slice(0, 16) : "\u2014";
}
function JobStatus({ state, enabled, manualRunning }) {
  if (state?.running || manualRunning) {
    return /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1 text-xs text-sky-600", children: [
      /* @__PURE__ */ jsx(Loader2, { className: "h-3.5 w-3.5 animate-spin" }),
      " Executando"
    ] });
  }
  if (!enabled) {
    return /* @__PURE__ */ jsxs("span", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", children: [
      "Desativada",
      state?.lastRunAt && /* @__PURE__ */ jsx(LastRun, { state })
    ] });
  }
  return /* @__PURE__ */ jsxs("span", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", children: [
    /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1", children: [
      /* @__PURE__ */ jsx(Clock, { className: "h-3.5 w-3.5" }),
      " Pr\xF3xima: ",
      formatDate(state?.nextRunAt)
    ] }),
    state?.lastRunAt && /* @__PURE__ */ jsx(LastRun, { state })
  ] });
}
function LastRun({ state }) {
  return /* @__PURE__ */ jsxs(
    "span",
    {
      className: cn("flex items-center gap-1", state.lastStatus === "error" ? "text-destructive" : "text-emerald-600"),
      title: state.lastError ?? void 0,
      children: [
        state.lastStatus === "error" ? /* @__PURE__ */ jsx(AlertCircle, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ jsx(CheckCircle2, { className: "h-3.5 w-3.5" }),
        "\xDAltima: ",
        formatDate(state.lastRunAt),
        state.lastDurationMs != null && ` \xB7 ${state.lastDurationMs} ms`
      ]
    }
  );
}
function CronJobsEditor({ value, onChange, states = [], disabled, savedJobs = [], canRun = false, hiddenJobIds }) {
  const stateById = new Map(states.map((state) => [state.jobId, state]));
  const runJob = useRunCronJob();
  const [confirmJob, setConfirmJob] = useState(null);
  const [runningJobId, setRunningJobId] = useState(null);
  const [expanded, setExpanded] = useState(() => /* @__PURE__ */ new Set());
  const [term, setTerm] = useState("");
  const shown = useMemo(() => hiddenJobIds?.size ? value.filter((job) => !hiddenJobIds.has(job.id)) : value, [hiddenJobIds, value]);
  const fuse = useMemo(() => new Fuse(shown, { keys: ["label", "id", "path"], threshold: 0.35, ignoreLocation: true }), [shown]);
  const visible = term.trim() ? fuse.search(term.trim()).map((result) => result.item) : shown;
  const executeNow = async (job) => {
    setConfirmJob(null);
    setRunningJobId(job.id);
    try {
      const result = await runJob.mutateAsync(job.id);
      if (result.ok) toast.success(`"${job.label}" executada (${result.message}, ${result.durationMs} ms)`);
      else toast.error(`"${job.label}" falhou: ${result.message}`);
    } catch (error) {
      toast.error(integrationErrorMessage(error, `N\xE3o foi poss\xEDvel executar "${job.label}"`));
    } finally {
      setRunningJobId(null);
    }
  };
  const updateJob = (job, patch) => onChange(value.map((candidate) => candidate === job ? { ...candidate, ...patch } : candidate));
  const removeJob = (job) => onChange(value.filter((candidate) => candidate !== job));
  const toggleExpanded = (id) => setExpanded((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const addJob = () => {
    let id = "nova-rotina";
    for (let n = 2; value.some((job) => job.id === id); n++) id = `nova-rotina-${n}`;
    setExpanded((prev) => new Set(prev).add(id));
    onChange([
      ...value,
      { id, label: "Nova rotina", kind: "http", path: "/api/routines/run", schedule: { type: "daily", time: "00:00" }, enabled: false }
    ]);
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsxs("div", { className: "relative", children: [
      /* @__PURE__ */ jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground", "aria-hidden": true }),
      /* @__PURE__ */ jsx(Input, { value: term, onChange: (event) => setTerm(event.target.value), placeholder: "Buscar rotina", "aria-label": "Buscar rotina", className: "pl-9" })
    ] }),
    visible.length === 0 ? /* @__PURE__ */ jsx("p", { className: "rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground", children: "Nenhuma rotina encontrada" }) : /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: visible.map((job) => {
      const isOpen = expanded.has(job.id);
      const isNew = !stateById.has(job.id) && job.id.startsWith("nova-rotina");
      return /* @__PURE__ */ jsxs(
        motion.div,
        {
          layout: true,
          initial: { opacity: 0, y: -8, scale: 0.98 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, height: 0, marginTop: 0, scale: 0.98 },
          transition: { duration: 0.22 },
          className: cn("rounded-lg border p-4 transition-opacity", !job.enabled && "opacity-70"),
          children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              job.kind === "http" ? /* @__PURE__ */ jsx(Globe, { className: "h-4 w-4 shrink-0 text-sky-600", "aria-hidden": true }) : /* @__PURE__ */ jsx(Cog, { className: "h-4 w-4 shrink-0 text-violet-600", "aria-hidden": true }),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => toggleExpanded(job.id),
                  "aria-expanded": isOpen,
                  className: "flex min-w-0 flex-1 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
                  children: [
                    /* @__PURE__ */ jsx("span", { className: "truncate font-medium", children: job.label }),
                    /* @__PURE__ */ jsx(ChevronDown, { className: cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180"), "aria-hidden": true })
                  ]
                }
              ),
              /* @__PURE__ */ jsx(
                RunNowButton,
                {
                  label: job.label,
                  pending: runningJobId === job.id,
                  blockReason: runNowBlockReason(job, savedJobs, canRun, Boolean(stateById.get(job.id)?.running)),
                  onClick: () => setConfirmJob(job)
                }
              ),
              /* @__PURE__ */ jsx(
                Switch,
                {
                  checked: job.enabled,
                  onCheckedChange: (enabled) => updateJob(job, { enabled }),
                  disabled,
                  "aria-label": `Ativar ${job.label}`
                }
              )
            ] }),
            /* @__PURE__ */ jsx("div", { className: "mt-2 pl-6", children: /* @__PURE__ */ jsx(JobStatus, { state: stateById.get(job.id), enabled: job.enabled, manualRunning: runningJobId === job.id }) }),
            /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: isOpen && /* @__PURE__ */ jsx(
              motion.div,
              {
                initial: { opacity: 0, height: 0 },
                animate: { opacity: 1, height: "auto" },
                exit: { opacity: 0, height: 0 },
                transition: { duration: 0.2, ease: "easeOut" },
                className: "overflow-hidden",
                children: /* @__PURE__ */ jsxs("div", { className: "space-y-4 pt-4", children: [
                  job.kind === "http" && /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsx(Label, { htmlFor: `cron-name-${job.id}`, className: "text-xs", children: "Nome" }),
                    /* @__PURE__ */ jsx(
                      Input,
                      {
                        id: `cron-name-${job.id}`,
                        "aria-label": "Nome da rotina",
                        value: job.label,
                        onChange: (event) => {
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
                          } else {
                            updateJob(job, { label });
                          }
                        },
                        disabled,
                        className: "font-medium"
                      }
                    )
                  ] }),
                  job.kind === "http" && /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsx(Label, { htmlFor: `cron-path-${job.id}`, className: "text-xs", children: "Caminho" }),
                    /* @__PURE__ */ jsx(
                      Input,
                      {
                        id: `cron-path-${job.id}`,
                        value: job.path ?? "",
                        onChange: (event) => updateJob(job, { path: event.target.value }),
                        placeholder: "/api/routines/...",
                        className: "font-mono text-xs",
                        disabled
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsx(ScheduleEditor, { value: job.schedule, onChange: (schedule) => updateJob(job, { schedule }), disabled, allowSeconds: true }),
                  /* @__PURE__ */ jsx(CronJobExtraFields, { job, onChange: (patch) => updateJob(job, patch), disabled }),
                  job.kind === "http" && /* @__PURE__ */ jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxs(
                    Button,
                    {
                      type: "button",
                      variant: "ghost",
                      size: "sm",
                      className: "gap-1.5 text-destructive hover:text-destructive",
                      onClick: () => removeJob(job),
                      disabled,
                      "aria-label": `Remover ${job.label}`,
                      children: [
                        /* @__PURE__ */ jsx(Trash2, { className: "h-4 w-4" }),
                        " Remover rotina"
                      ]
                    }
                  ) })
                ] })
              }
            ) })
          ]
        },
        job.id
      );
    }) }),
    /* @__PURE__ */ jsxs(Button, { type: "button", variant: "outline", size: "sm", onClick: addJob, disabled, children: [
      /* @__PURE__ */ jsx(Plus, { className: "mr-1.5 h-4 w-4" }),
      " Adicionar rotina"
    ] }),
    /* @__PURE__ */ jsx(
      RunNowDialog,
      {
        open: confirmJob !== null,
        onOpenChange: (open) => !open && setConfirmJob(null),
        title: /* @__PURE__ */ jsxs(Fragment, { children: [
          "Executar \u201C",
          confirmJob?.label,
          "\u201D agora?"
        ] }),
        description: "A rotina salva ser\xE1 executada imediatamente, com os mesmos efeitos da execu\xE7\xE3o agendada. A pr\xF3xima execu\xE7\xE3o agendada n\xE3o muda.",
        onConfirm: () => confirmJob && void executeNow(confirmJob)
      }
    )
  ] });
}

export {
  runNowBlockReason,
  CronJobsEditor
};
