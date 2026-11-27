"use client";

// src/react/runtime.ts
var current = null;
function setClientRuntime(runtime) {
  current = runtime;
}
function clientRuntime() {
  if (!current) throw new Error("@nandobfer/integracoes: envolva a central com <IntegrationsProvider>");
  return current;
}
var integrationsApi = () => clientRuntime().api;
function apiUrl(path) {
  const base = clientRuntime().apiBasePath.replace(/\/+$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
function isRealtimeAvailable() {
  return current?.realtime?.isAvailable() === true;
}
function apiErrorMessage(error, fallback = "N\xE3o foi poss\xEDvel concluir a a\xE7\xE3o.") {
  const response = error?.response;
  const message = response?.data?.error;
  return typeof message === "string" && message ? message : fallback;
}
function appChannel() {
  return current?.appChannel ?? "private-app";
}
function acquireChannel(channel) {
  return clientRuntime().realtime.acquire(channel);
}
function releaseChannel(channel) {
  clientRuntime().realtime?.release(channel);
}
function unwrapApi(response) {
  if (!response.success || response.data === void 0) throw new Error(response.error ?? "Resposta inv\xE1lida");
  return response.data;
}

// src/react/provider.tsx
import { createContext, useContext } from "react";
import { jsx } from "react/jsx-runtime";
var IntegrationsContext = createContext(null);
var dynamicDefinitions = /* @__PURE__ */ new Map();
var currentRegistry = null;
function rememberDefinition(def) {
  if (!currentRegistry?.has(def.id)) dynamicDefinitions.set(def.id, def);
}
function clientDefinition(id) {
  return currentRegistry?.get(id) ?? dynamicDefinitions.get(id);
}
function IntegrationsProvider({ registry, clients = [], api, apiBasePath = "/api", realtime, appChannel: appChannel2, slots = {}, ui = {}, children }) {
  setClientRuntime({ api, apiBasePath, realtime, appChannel: appChannel2 });
  currentRegistry = registry;
  return /* @__PURE__ */ jsx(IntegrationsContext.Provider, { value: { registry, clients, slots, ui }, children });
}
function useIntegrationsContext() {
  const value = useContext(IntegrationsContext);
  if (!value) throw new Error("@nandobfer/integracoes: envolva a central com <IntegrationsProvider>");
  return value;
}
function useIntegrationsUi() {
  return useContext(IntegrationsContext)?.ui ?? {};
}
function useIntegrationsRegistry() {
  return useIntegrationsContext().registry;
}
function useClientAdapter(def) {
  const { clients } = useIntegrationsContext();
  if (!def) return void 0;
  return clients.find((adapter) => adapter.id === def.id) ?? (def.kind ? clients.find((adapter) => adapter.kind === def.kind && !adapter.id) : void 0);
}

// src/react/hooks/useIntegrations.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
var INTEGRATIONS_QUERY_KEY = "integrations";
var integrationsListKey = [INTEGRATIONS_QUERY_KEY, "list"];
var integrationDetailKey = (id) => [INTEGRATIONS_QUERY_KEY, "detail", id];
var STATUS_POLL_REALTIME_MS = 6e4;
var STATUS_POLL_FALLBACK_MS = 15e3;
function statusPollInterval() {
  return isRealtimeAvailable() ? STATUS_POLL_REALTIME_MS : STATUS_POLL_FALLBACK_MS;
}
function integrationErrorMessage(error, fallback) {
  return apiErrorMessage(error, fallback);
}
function applyIntegrationHealth(queryClient, id, patch) {
  const merge = (current2) => {
    if (patch.checkedAt && current2.checkedAt && patch.checkedAt < current2.checkedAt) {
      return { ...current2, checking: patch.checking ?? current2.checking };
    }
    return { ...current2, ...patch };
  };
  queryClient.setQueryData(
    integrationsListKey,
    (list) => list?.map((item) => item.id === id ? { ...item, health: merge(item.health) } : item)
  );
  queryClient.setQueryData(
    integrationDetailKey(id),
    (detail) => detail ? { ...detail, health: merge(detail.health) } : detail
  );
}
function useIntegrations() {
  return useQuery({
    queryKey: integrationsListKey,
    queryFn: async () => {
      const { data } = await integrationsApi().get("/integrations");
      return data.data;
    },
    // Status também muda pelo health check periódico do servidor. Só com a aba visível.
    refetchInterval: statusPollInterval,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true
  });
}
function useIntegration(id) {
  return useQuery({
    queryKey: integrationDetailKey(id),
    queryFn: async () => {
      const { data } = await integrationsApi().get(`/integrations/${id}`);
      if (data.data?.definition) rememberDefinition(data.data.definition);
      return data.data;
    },
    // Crons mostra o estado das rotinas, que muda sozinho: mantém 30s.
    refetchInterval: (query) => query.state.data?.cronStates ? Math.min(3e4, statusPollInterval()) : statusPollInterval(),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true
  });
}
function useUpdateIntegration(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input) => {
      const { data } = await integrationsApi().patch(`/integrations/${id}`, input);
      return data.data;
    },
    onSuccess: (detail) => {
      queryClient.setQueryData(integrationDetailKey(id), detail);
      void queryClient.invalidateQueries({ queryKey: integrationsListKey });
    }
  });
}
function useRunCronJob(integrationId = "crons") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (jobId) => {
      const { data } = await integrationsApi().post(
        `/integrations/${integrationId}/jobs/${encodeURIComponent(jobId)}/run`
      );
      return data.data;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: integrationDetailKey(integrationId) });
    }
  });
}
function useIntegrationName(id) {
  const queryClient = useQueryClient();
  return clientDefinition(id)?.name ?? queryClient.getQueryData(integrationsListKey)?.find((item) => item.id === id)?.name ?? id;
}

// src/react/ui/button.tsx
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

// src/react/lib/utils.ts
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// src/react/ui/button.tsx
import { jsx as jsx2 } from "react/jsx-runtime";
var buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline: "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline"
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);
var Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return /* @__PURE__ */ jsx2(
      Comp,
      {
        className: cn(buttonVariants({ variant, size, className })),
        ref,
        ...props
      }
    );
  }
);
Button.displayName = "Button";

// src/react/ui/tooltip.tsx
import * as React2 from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";

// src/react/ui/portal-container.tsx
import { createContext as createContext2, useContext as useContext2 } from "react";
import { jsx as jsx3 } from "react/jsx-runtime";
var PortalContainerContext = createContext2(null);
function usePortalContainer() {
  return useContext2(PortalContainerContext) ?? void 0;
}

// src/react/ui/tooltip.tsx
import { jsx as jsx4 } from "react/jsx-runtime";
var TooltipProvider = TooltipPrimitive.Provider;
var Tooltip = TooltipPrimitive.Root;
var TooltipTrigger = TooltipPrimitive.Trigger;
var TooltipContent = React2.forwardRef(({ className, sideOffset = 4, ...props }, ref) => /* @__PURE__ */ jsx4(TooltipPrimitive.Portal, { container: usePortalContainer(), children: /* @__PURE__ */ jsx4(
  TooltipPrimitive.Content,
  {
    ref,
    sideOffset,
    className: cn(
      "z-50 overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
      className
    ),
    ...props
  }
) }));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

// src/react/central/IconAction.tsx
import { jsx as jsx5, jsxs } from "react/jsx-runtime";
function IconAction({ label, icon, className, variant = "ghost", ...props }) {
  return /* @__PURE__ */ jsx5(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsx5(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx5(Button, { type: "button", variant, size: "icon", className: cn("h-8 w-8", className), "aria-label": label, ...props, children: icon }) }),
    /* @__PURE__ */ jsx5(TooltipContent, { children: label })
  ] }) });
}

// src/react/central/DebugToggleIconButton.tsx
import { AnimatePresence, motion } from "framer-motion";
import { Bug } from "lucide-react";
import { jsx as jsx6, jsxs as jsxs2 } from "react/jsx-runtime";
function DebugToggleIconButton({ visible = true, open, onToggle, panelId, className = "ml-auto shrink-0" }) {
  const label = open ? "Fechar logs de debug" : "Abrir logs de debug";
  return /* @__PURE__ */ jsx6(AnimatePresence, { initial: false, children: visible && /* @__PURE__ */ jsx6(motion.div, { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.9 }, transition: { duration: 0.15 }, className, children: /* @__PURE__ */ jsx6(TooltipProvider, { children: /* @__PURE__ */ jsxs2(Tooltip, { children: [
    /* @__PURE__ */ jsx6(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx6(Button, { type: "button", variant: "ghost", size: "icon", onClick: onToggle, "aria-label": label, "aria-expanded": open, "aria-controls": panelId, className: cn(open && "bg-accent text-primary"), children: /* @__PURE__ */ jsx6(Bug, { className: "h-4 w-4" }) }) }),
    /* @__PURE__ */ jsx6(TooltipContent, { children: label })
  ] }) }) }, "debug-toggle") });
}

// src/react/central/IntegrationBadges.tsx
import { motion as motion2 } from "framer-motion";

// src/core/fields.ts
var INTEGRATION_ENVIRONMENT_LABELS = {
  interno: "Interno",
  externo: "Externo"
};
var isCardManagedField = (field) => field.group === "card" || field.managed === true;
function conditionValue(fields, values, key) {
  const raw = values[key];
  if (raw !== void 0 && raw !== null && raw !== "") return String(raw);
  const controller = fields.find((field) => field.key === key);
  return controller?.defaultValue === void 0 ? "" : String(controller.defaultValue);
}
function isConditionMet(condition, fields, values) {
  if (!condition) return true;
  return conditionValue(fields, values, condition.field) === condition.equals;
}
function isPublicFieldVisible(field, fields, values) {
  return isConditionMet(field.visibleWhen, fields, values);
}
function findMissingConditionalField(fields, values, touched) {
  return fields.find((field) => {
    if (!field.required || !field.visibleWhen) return false;
    if (!touched.includes(field.key) && !touched.includes(field.visibleWhen.field)) return false;
    if (!isPublicFieldVisible(field, fields, values)) return false;
    const value = values[field.key];
    return value === void 0 || value === null || String(value).trim() === "";
  });
}

// src/core/schedule.ts
var SCHEDULE_TIMEZONE = "America/Sao_Paulo";
var SCHEDULE_TYPE_LABELS = {
  interval: "A cada intervalo",
  daily: "Diariamente",
  weekly: "Semanalmente",
  monthly: "Mensalmente"
};
var WEEKDAY_LABELS = ["Domingo", "Segunda", "Ter\xE7a", "Quarta", "Quinta", "Sexta", "S\xE1bado"];
var WEEKDAY_SHORT_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "S\xE1b"];
var TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
var MINUTE_MS = 6e4;
var MIN_INTERVAL_SECONDS = 10;
var MAX_INTERVAL_SECONDS = 3600;
function isSecondsSchedule(schedule) {
  return schedule.type === "interval" && "seconds" in schedule && typeof schedule.seconds === "number";
}
var DAY_MS = 24 * 60 * MINUTE_MS;
function isValidTime(time) {
  return TIME_RE.test(time);
}
function validateSchedule(schedule) {
  switch (schedule.type) {
    case "interval":
      if (isSecondsSchedule(schedule)) {
        if (!Number.isInteger(schedule.seconds) || schedule.seconds < MIN_INTERVAL_SECONDS || schedule.seconds > MAX_INTERVAL_SECONDS) {
          return `O intervalo deve ser um n\xFAmero inteiro de segundos entre ${MIN_INTERVAL_SECONDS} e ${MAX_INTERVAL_SECONDS}`;
        }
        return null;
      }
      if (!Number.isInteger(schedule.minutes) || schedule.minutes < 1 || schedule.minutes > 7 * 24 * 60) {
        return "O intervalo deve ser um n\xFAmero inteiro de minutos entre 1 e 10080";
      }
      return null;
    case "daily":
      return isValidTime(schedule.time) ? null : "Informe um hor\xE1rio v\xE1lido (HH:mm)";
    case "weekly":
      if (!isValidTime(schedule.time)) return "Informe um hor\xE1rio v\xE1lido (HH:mm)";
      if (schedule.days.length === 0) return "Selecione ao menos um dia da semana";
      if (schedule.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return "Dia da semana inv\xE1lido";
      return null;
    case "monthly":
      if (!isValidTime(schedule.time)) return "Informe um hor\xE1rio v\xE1lido (HH:mm)";
      if (!Number.isInteger(schedule.day) || schedule.day < 1 || schedule.day > 31) {
        return "O dia do m\xEAs deve estar entre 1 e 31";
      }
      return null;
  }
}
var partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: SCHEDULE_TIMEZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  weekday: "short",
  hourCycle: "h23"
});
function describeSeconds(seconds) {
  if (seconds % 60 === 0) return describeInterval(seconds / 60);
  return `A cada ${seconds} segundos`;
}
function describeInterval(minutes) {
  if (minutes % (24 * 60) === 0) {
    const days = minutes / (24 * 60);
    return days === 1 ? "A cada dia" : `A cada ${days} dias`;
  }
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return hours === 1 ? "A cada hora" : `A cada ${hours} horas`;
  }
  return minutes === 1 ? "A cada minuto" : `A cada ${minutes} minutos`;
}
function joinPt(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}
function describeSchedule(schedule) {
  switch (schedule.type) {
    case "interval":
      return isSecondsSchedule(schedule) ? describeSeconds(schedule.seconds) : describeInterval(schedule.minutes);
    case "daily":
      return `Todos os dias \xE0s ${schedule.time}`;
    case "weekly": {
      const days = [...new Set(schedule.days)].sort((a, b) => a - b);
      if (days.length === 7) return `Todos os dias \xE0s ${schedule.time}`;
      if (days.length === 5 && days.every((d) => d >= 1 && d <= 5)) return `De segunda a sexta \xE0s ${schedule.time}`;
      return `${joinPt(days.map((d) => WEEKDAY_LABELS[d] ?? "?"))} \xE0s ${schedule.time}`;
    }
    case "monthly":
      return `Todo dia ${schedule.day} do m\xEAs \xE0s ${schedule.time}`;
  }
}

// src/core/log-format.ts
var ANSI = {
  reset: "\x1B[0m",
  dim: "\x1B[2m",
  bold: "\x1B[1m",
  red: "\x1B[31m",
  green: "\x1B[32m",
  yellow: "\x1B[33m",
  blue: "\x1B[34m",
  magenta: "\x1B[35m",
  cyan: "\x1B[36m",
  gray: "\x1B[90m"
};
var LEVEL_STYLE = {
  info: { label: "INFO ", color: ANSI.blue },
  step: { label: "STEP ", color: ANSI.cyan },
  request: { label: "REQ \u2192", color: ANSI.magenta },
  response: { label: "RES \u2190", color: ANSI.magenta },
  success: { label: "OK   ", color: ANSI.green },
  warn: { label: "WARN ", color: ANSI.yellow },
  error: { label: "ERROR", color: ANSI.red }
};
function pad(n, size = 2) {
  return String(n).padStart(size, "0");
}
function formatLogTimestamp(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const local = new Date(date.getTime() - 3 * 60 * 60 * 1e3);
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())} ${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}.` + pad(local.getUTCMilliseconds(), 3);
}
function stringifyLogData(data, maxLength = 4e3) {
  if (data === void 0) return "";
  let text;
  try {
    text = typeof data === "string" ? data : JSON.stringify(data);
  } catch {
    text = String(data);
  }
  return text.length > maxLength ? `${text.slice(0, maxLength)}\u2026 (+${text.length - maxLength} caracteres)` : text;
}
function formatLogLine(line, options = {}) {
  const color = options.color !== false;
  const style = LEVEL_STYLE[line.level] ?? LEVEL_STYLE.info;
  const c = (code, text) => color ? `${code}${text}${ANSI.reset}` : text;
  const tag = options.tag ?? line.integrationId.toUpperCase();
  const data = stringifyLogData(line.data);
  return [
    c(ANSI.gray, `[${formatLogTimestamp(line.ts)}]`),
    c(`${ANSI.bold}${ANSI.cyan}`, `[${tag}]`),
    c(`${ANSI.bold}${style.color}`, style.label),
    line.level === "error" ? c(ANSI.red, line.message) : line.level === "success" ? c(ANSI.green, line.message) : line.message,
    data ? c(ANSI.dim, data) : ""
  ].filter(Boolean).join(" ");
}

// src/react/central/IntegrationBadges.tsx
import { jsx as jsx7, jsxs as jsxs3 } from "react/jsx-runtime";
var STATUS_STYLE = {
  ok: { dot: "bg-emerald-500", ring: "bg-emerald-500/40", label: "Conectado" },
  warn: { dot: "bg-amber-500", ring: "bg-amber-500/40", label: "Dispon\xEDvel com restri\xE7\xE3o" },
  error: { dot: "bg-red-500", ring: "bg-red-500/40", label: "Falha na conex\xE3o" },
  unknown: { dot: "bg-slate-400", ring: "bg-slate-400/30", label: "Ainda n\xE3o verificado" }
};
var CHECKING_LABEL = "Verificando conex\xE3o...";
function IntegrationStatusDot({ health }) {
  const style = STATUS_STYLE[health.status];
  if (health.checking) {
    return /* @__PURE__ */ jsx7(TooltipProvider, { children: /* @__PURE__ */ jsxs3(Tooltip, { children: [
      /* @__PURE__ */ jsx7(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxs3(
        motion2.span,
        {
          className: "relative inline-flex h-3 w-3",
          "aria-label": CHECKING_LABEL,
          "data-status": "checking",
          tabIndex: 0,
          initial: { scale: 0.4, opacity: 0 },
          animate: { scale: 1, opacity: 1 },
          transition: { type: "spring", stiffness: 400, damping: 20 },
          children: [
            /* @__PURE__ */ jsx7("span", { className: "absolute inset-0 rounded-full bg-sky-500/25" }),
            /* @__PURE__ */ jsx7(
              motion2.span,
              {
                className: "absolute inset-0 rounded-full border-2 border-sky-500 border-t-transparent",
                animate: { rotate: 360 },
                transition: { duration: 0.8, repeat: Infinity, ease: "linear" }
              }
            )
          ]
        },
        "checking"
      ) }),
      /* @__PURE__ */ jsx7(TooltipContent, { children: CHECKING_LABEL })
    ] }) });
  }
  return /* @__PURE__ */ jsx7(TooltipProvider, { children: /* @__PURE__ */ jsxs3(Tooltip, { children: [
    /* @__PURE__ */ jsx7(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxs3("span", { className: "relative inline-flex h-3 w-3", "aria-label": style.label, "data-status": health.status, tabIndex: 0, children: [
      health.status !== "unknown" && /* @__PURE__ */ jsx7(
        motion2.span,
        {
          className: cn("absolute inline-flex h-full w-full rounded-full", style.ring),
          initial: { scale: 1, opacity: 0.7 },
          animate: { scale: 2.2, opacity: 0 },
          transition: { duration: 1.8, repeat: Infinity, ease: "easeOut" }
        }
      ),
      /* @__PURE__ */ jsx7(
        motion2.span,
        {
          className: cn("relative inline-flex h-3 w-3 rounded-full", style.dot),
          initial: { scale: 0.4 },
          animate: { scale: [0.4, 1.35, 1] },
          transition: { duration: 0.45, ease: "easeOut", times: [0, 0.6, 1] }
        },
        `${health.status}:${health.checkedAt ?? ""}`
      )
    ] }) }),
    /* @__PURE__ */ jsxs3(TooltipContent, { className: "max-w-xs", children: [
      /* @__PURE__ */ jsx7("p", { className: "font-medium", children: style.label }),
      health.message && /* @__PURE__ */ jsx7("p", { className: "text-xs opacity-80", children: health.message }),
      health.checkedAt && /* @__PURE__ */ jsxs3("p", { className: "mt-1 text-xs opacity-70", children: [
        health.source === "scheduler" ? "Verifica\xE7\xE3o autom\xE1tica" : "Teste manual",
        " em",
        " ",
        formatLogTimestamp(health.checkedAt).slice(0, 19),
        health.latencyMs !== void 0 ? ` \xB7 ${health.latencyMs} ms` : ""
      ] })
    ] })
  ] }) });
}
function EnvironmentBadge({ environment }) {
  return /* @__PURE__ */ jsx7(
    "span",
    {
      className: cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        environment === "interno" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" : "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300"
      ),
      children: INTEGRATION_ENVIRONMENT_LABELS[environment]
    }
  );
}

// src/react/ui/form-grid.ts
var LAST_ODD_FULL_ROW = "sm:[&>*:last-child:nth-child(odd)]:col-span-2";
var FORM_GRID = `grid gap-4 sm:grid-cols-2 ${LAST_ODD_FULL_ROW}`;
var FORM_GRID_COMPACT = `grid gap-3 sm:grid-cols-2 ${LAST_ODD_FULL_ROW}`;
var FORM_GRID_WIDE = `grid gap-5 sm:grid-cols-2 ${LAST_ODD_FULL_ROW}`;

// src/react/central/detail/draft.ts
function draftFrom(detail) {
  const publicValues = {};
  for (const [key, value] of Object.entries(detail.publicValues)) publicValues[key] = value ?? "";
  return { environment: detail.environment, debugMode: detail.debugMode, swaggerUrl: detail.swaggerUrl ?? "", publicValues, secrets: {} };
}
function buildIntegrationPatch(fields, detail, draft) {
  const patch = {};
  if (draft.environment !== detail.environment) patch.environment = draft.environment;
  if (draft.debugMode !== detail.debugMode) patch.debugMode = draft.debugMode;
  if (!detail.swaggerUrlManaged && draft.swaggerUrl.trim() !== (detail.swaggerUrl ?? "")) patch.swaggerUrl = draft.swaggerUrl.trim();
  const publicValues = {};
  for (const field of fields) {
    if (isCardManagedField(field)) continue;
    const current2 = draft.publicValues[field.key];
    const saved = detail.publicValues[field.key] ?? "";
    if (JSON.stringify(current2) === JSON.stringify(saved)) continue;
    if (field.kind === "number") {
      if (current2 === "" || current2 === void 0) continue;
      publicValues[field.key] = Number(current2);
    } else {
      publicValues[field.key] = current2;
    }
  }
  if (Object.keys(publicValues).length > 0) patch.publicValues = publicValues;
  const secrets = Object.fromEntries(Object.entries(draft.secrets).filter(([, action]) => action !== void 0));
  if (Object.keys(secrets).length > 0) patch.secrets = secrets;
  return patch;
}
var cardMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: "easeOut" }
};

// src/react/central/detail/DetailActions.tsx
import { Loader2, Save, Undo2 } from "lucide-react";
import { jsx as jsx8, jsxs as jsxs4 } from "react/jsx-runtime";
function DetailActions({ dirty, pending, onUndo }) {
  return /* @__PURE__ */ jsxs4("div", { className: "flex justify-end gap-2 border-t border-gray-200 pt-6 dark:border-gray-700", children: [
    /* @__PURE__ */ jsxs4(Button, { type: "button", variant: "outline", onClick: onUndo, disabled: !dirty || pending, children: [
      /* @__PURE__ */ jsx8(Undo2, { className: "mr-2 h-4 w-4" }),
      " Desfazer"
    ] }),
    /* @__PURE__ */ jsxs4(Button, { type: "submit", disabled: !dirty || pending, children: [
      pending ? /* @__PURE__ */ jsx8(Loader2, { className: "mr-2 h-4 w-4 animate-spin" }) : /* @__PURE__ */ jsx8(Save, { className: "mr-2 h-4 w-4" }),
      "Salvar"
    ] })
  ] });
}

// src/react/central/detail/debug-toggle-context.tsx
import { createContext as createContext3, useContext as useContext3 } from "react";
var DEBUG_DIALOG_MEDIA_QUERY = "(max-width: 1279px)";
var IntegrationDebugToggleContext = createContext3(null);
var IntegrationDebugToggleProvider = IntegrationDebugToggleContext.Provider;
function useIntegrationDebugToggle() {
  return useContext3(IntegrationDebugToggleContext);
}

// src/react/central/detail/DebugToggleButton.tsx
import { jsx as jsx9 } from "react/jsx-runtime";
function DebugToggleButton() {
  const debug = useIntegrationDebugToggle();
  return /* @__PURE__ */ jsx9(DebugToggleIconButton, { visible: !!debug?.available, open: !!debug?.open, onToggle: () => debug?.toggle(), panelId: debug?.panelId ?? "" });
}

// src/react/central/detail/DetailHeader.tsx
import Link from "next/link.js";
import { AnimatePresence as AnimatePresence2, motion as motion3 } from "framer-motion";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Fragment, jsx as jsx10, jsxs as jsxs5 } from "react/jsx-runtime";
function DetailHeader({ def, data, hasAnySecret }) {
  const registry = useIntegrationsRegistry();
  const parentName = useIntegrationName(def.parent ?? "");
  const back = def.parent ? { href: registry.path(def.parent), label: `Voltar para ${parentName}` } : { href: registry.basePath, label: "Voltar para Integra\xE7\xF5es" };
  return /* @__PURE__ */ jsxs5(Fragment, { children: [
    /* @__PURE__ */ jsxs5(motion3.div, { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, className: "flex items-start gap-3", children: [
      /* @__PURE__ */ jsx10(Button, { asChild: true, variant: "ghost", size: "icon", className: "mt-0.5", "aria-label": back.label, children: /* @__PURE__ */ jsx10(Link, { href: back.href, children: /* @__PURE__ */ jsx10(ArrowLeft, { className: "h-4 w-4" }) }) }),
      /* @__PURE__ */ jsxs5("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsxs5("h1", { className: "flex items-center gap-3 text-lg font-semibold md:text-2xl", children: [
          def.name,
          /* @__PURE__ */ jsx10(IntegrationStatusDot, { health: data.health })
        ] }),
        /* @__PURE__ */ jsx10("p", { className: "mt-1 text-sm text-muted-foreground", children: def.description }),
        data.updatedAt && /* @__PURE__ */ jsxs5("p", { className: "mt-1 text-xs text-muted-foreground", children: [
          "\xDAltima altera\xE7\xE3o em ",
          formatLogTimestamp(data.updatedAt).slice(0, 16)
        ] })
      ] }),
      /* @__PURE__ */ jsx10(DebugToggleButton, {})
    ] }),
    /* @__PURE__ */ jsx10(AnimatePresence2, { children: hasAnySecret && !data.encryptionKeyConfigured && /* @__PURE__ */ jsxs5(
      motion3.div,
      {
        initial: { opacity: 0, height: 0 },
        animate: { opacity: 1, height: "auto" },
        exit: { opacity: 0, height: 0 },
        className: "flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
        children: [
          /* @__PURE__ */ jsx10(AlertTriangle, { className: "mt-0.5 h-4 w-4 shrink-0" }),
          "Chave de criptografia ausente no servidor (INTEGRATIONS_ENCRYPTION_KEY). Os campos privados continuam sendo lidos do .env e n\xE3o podem ser alterados por aqui."
        ]
      }
    ) })
  ] });
}

// src/react/central/detail/GeneralCard.tsx
import { motion as motion4 } from "framer-motion";
import { Bug as Bug2 } from "lucide-react";

// src/react/ui/card.tsx
import * as React3 from "react";
import { jsx as jsx11 } from "react/jsx-runtime";
var Card = React3.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx11(
  "div",
  {
    ref,
    className: cn(
      "rounded-xl border bg-card text-card-foreground shadow",
      className
    ),
    ...props
  }
));
Card.displayName = "Card";
var CardHeader = React3.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx11(
  "div",
  {
    ref,
    className: cn("flex flex-col space-y-1.5 p-6", className),
    ...props
  }
));
CardHeader.displayName = "CardHeader";
var CardTitle = React3.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx11(
  "div",
  {
    ref,
    className: cn("font-semibold leading-none tracking-tight", className),
    ...props
  }
));
CardTitle.displayName = "CardTitle";
var CardDescription = React3.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx11(
  "div",
  {
    ref,
    className: cn("text-sm text-muted-foreground", className),
    ...props
  }
));
CardDescription.displayName = "CardDescription";
var CardContent = React3.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx11("div", { ref, className: cn("p-6 pt-0", className), ...props }));
CardContent.displayName = "CardContent";
var CardFooter = React3.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx11(
  "div",
  {
    ref,
    className: cn("flex items-center p-6 pt-0", className),
    ...props
  }
));
CardFooter.displayName = "CardFooter";

// src/react/ui/label.tsx
import * as React4 from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cva as cva2 } from "class-variance-authority";
import { jsx as jsx12 } from "react/jsx-runtime";
var labelVariants = cva2(
  "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
);
var Label = React4.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx12(
  LabelPrimitive.Root,
  {
    ref,
    className: cn(labelVariants(), className),
    ...props
  }
));
Label.displayName = LabelPrimitive.Root.displayName;

// src/react/ui/select.tsx
import * as React5 from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { jsx as jsx13, jsxs as jsxs6 } from "react/jsx-runtime";
function Select({ onValueChange, ...props }) {
  return /* @__PURE__ */ jsx13(
    SelectPrimitive.Root,
    {
      ...props,
      onValueChange: (value) => {
        if (value === "") return;
        onValueChange?.(value);
      }
    }
  );
}
var SelectValue = SelectPrimitive.Value;
var SelectTrigger = React5.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs6(
  SelectPrimitive.Trigger,
  {
    ref,
    className: cn(
      "flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background data-[placeholder]:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
      className
    ),
    ...props,
    children: [
      children,
      /* @__PURE__ */ jsx13(SelectPrimitive.Icon, { asChild: true, children: /* @__PURE__ */ jsx13(ChevronDown, { className: "h-4 w-4 opacity-50" }) })
    ]
  }
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;
var SelectScrollUpButton = React5.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx13(
  SelectPrimitive.ScrollUpButton,
  {
    ref,
    className: cn(
      "flex cursor-default items-center justify-center py-1",
      className
    ),
    ...props,
    children: /* @__PURE__ */ jsx13(ChevronUp, { className: "h-4 w-4" })
  }
));
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName;
var SelectScrollDownButton = React5.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx13(
  SelectPrimitive.ScrollDownButton,
  {
    ref,
    className: cn(
      "flex cursor-default items-center justify-center py-1",
      className
    ),
    ...props,
    children: /* @__PURE__ */ jsx13(ChevronDown, { className: "h-4 w-4" })
  }
));
SelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName;
var SelectContent = React5.forwardRef(({ className, children, position = "popper", ...props }, ref) => /* @__PURE__ */ jsx13(SelectPrimitive.Portal, { container: usePortalContainer(), children: /* @__PURE__ */ jsxs6(
  SelectPrimitive.Content,
  {
    ref,
    className: cn(
      "relative z-50 max-h-[var(--radix-select-content-available-height)] min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[var(--radix-select-content-transform-origin)]",
      position === "popper" && "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
      className
    ),
    position,
    ...props,
    children: [
      /* @__PURE__ */ jsx13(SelectScrollUpButton, {}),
      /* @__PURE__ */ jsx13(
        SelectPrimitive.Viewport,
        {
          className: cn(
            "p-1",
            position === "popper" && "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
          ),
          children
        }
      ),
      /* @__PURE__ */ jsx13(SelectScrollDownButton, {})
    ]
  }
) }));
SelectContent.displayName = SelectPrimitive.Content.displayName;
var SelectLabel = React5.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx13(
  SelectPrimitive.Label,
  {
    ref,
    className: cn("px-2 py-1.5 text-sm font-semibold", className),
    ...props
  }
));
SelectLabel.displayName = SelectPrimitive.Label.displayName;
var SelectItem = React5.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs6(
  SelectPrimitive.Item,
  {
    ref,
    className: cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    ),
    ...props,
    children: [
      /* @__PURE__ */ jsx13("span", { className: "absolute right-2 flex h-3.5 w-3.5 items-center justify-center", children: /* @__PURE__ */ jsx13(SelectPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx13(Check, { className: "h-4 w-4" }) }) }),
      /* @__PURE__ */ jsx13(SelectPrimitive.ItemText, { children })
    ]
  }
));
SelectItem.displayName = SelectPrimitive.Item.displayName;
var SelectSeparator = React5.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx13(
  SelectPrimitive.Separator,
  {
    ref,
    className: cn("-mx-1 my-1 h-px bg-muted", className),
    ...props
  }
));
SelectSeparator.displayName = SelectPrimitive.Separator.displayName;

// src/react/ui/switch.tsx
import * as React6 from "react";
import { jsx as jsx14, jsxs as jsxs7 } from "react/jsx-runtime";
var Switch = React6.forwardRef(
  ({ className, onCheckedChange, checked, defaultChecked, ...props }, ref) => {
    const [isChecked, setIsChecked] = React6.useState(defaultChecked || checked || false);
    React6.useEffect(() => {
      if (checked !== void 0) {
        setIsChecked(checked);
      }
    }, [checked]);
    const handleChange = (e) => {
      const newChecked = e.target.checked;
      setIsChecked(newChecked);
      onCheckedChange?.(newChecked);
      props.onChange?.(e);
    };
    return /* @__PURE__ */ jsxs7("label", { className: "relative inline-flex items-center cursor-pointer", children: [
      /* @__PURE__ */ jsx14("input", { type: "checkbox", ref, className: "sr-only peer", checked: isChecked, onChange: handleChange, ...props }),
      /* @__PURE__ */ jsx14(
        "div",
        {
          className: cn(
            "w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/30 dark:peer-focus:ring-primary/40 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary",
            props.disabled && "opacity-50 cursor-not-allowed",
            className
          )
        }
      )
    ] });
  }
);
Switch.displayName = "Switch";

// src/react/central/detail/GeneralCard.tsx
import { jsx as jsx15, jsxs as jsxs8 } from "react/jsx-runtime";
function GeneralCard({ draft, setDraft, readOnly }) {
  return /* @__PURE__ */ jsx15(motion4.div, { ...cardMotion, children: /* @__PURE__ */ jsxs8(Card, { children: [
    /* @__PURE__ */ jsx15(CardHeader, { children: /* @__PURE__ */ jsx15(CardTitle, { className: "text-base", children: "Geral" }) }),
    /* @__PURE__ */ jsxs8(CardContent, { className: FORM_GRID_WIDE, children: [
      /* @__PURE__ */ jsxs8("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsx15(Label, { children: "Ambiente" }),
        /* @__PURE__ */ jsxs8(
          Select,
          {
            value: draft.environment,
            onValueChange: (environment) => setDraft({ ...draft, environment }),
            disabled: readOnly,
            children: [
              /* @__PURE__ */ jsx15(SelectTrigger, { "aria-label": "Ambiente", children: /* @__PURE__ */ jsx15(SelectValue, {}) }),
              /* @__PURE__ */ jsx15(SelectContent, { children: Object.keys(INTEGRATION_ENVIRONMENT_LABELS).map((env) => /* @__PURE__ */ jsx15(SelectItem, { value: env, children: INTEGRATION_ENVIRONMENT_LABELS[env] }, env)) })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs8("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxs8(Label, { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx15(Bug2, { className: "h-3.5 w-3.5 text-amber-600" }),
          " Modo debug"
        ] }),
        /* @__PURE__ */ jsxs8("div", { className: "flex h-10 items-center gap-3", children: [
          /* @__PURE__ */ jsx15(
            Switch,
            {
              checked: draft.debugMode,
              onCheckedChange: (debugMode) => setDraft({ ...draft, debugMode }),
              disabled: readOnly,
              "aria-label": "Modo debug"
            }
          ),
          /* @__PURE__ */ jsx15("span", { className: "text-xs text-muted-foreground", children: "Registra chamadas, eventos e etapas (retidos por 48h)" })
        ] })
      ] })
    ] })
  ] }) });
}

// src/react/central/SegmentedField.tsx
import { AnimatePresence as AnimatePresence3, motion as motion5 } from "framer-motion";
import { jsx as jsx16, jsxs as jsxs9 } from "react/jsx-runtime";
function SegmentedField({ field, value, onChange, disabled }) {
  const labelId = `field-${field.key}-label`;
  const current2 = value || String(field.defaultValue ?? "");
  return /* @__PURE__ */ jsxs9("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsxs9(Label, { id: labelId, children: [
      field.label,
      field.required && /* @__PURE__ */ jsx16("span", { className: "text-destructive", children: " *" })
    ] }),
    /* @__PURE__ */ jsx16("div", { role: "radiogroup", "aria-labelledby": labelId, className: "inline-flex h-10 w-full rounded-md border bg-muted/40 p-1", children: (field.options ?? []).map((option) => {
      const selected = option.value === current2;
      return /* @__PURE__ */ jsxs9(
        "button",
        {
          type: "button",
          role: "radio",
          "aria-checked": selected,
          disabled,
          onClick: () => !selected && onChange(option.value),
          className: cn(
            "relative flex-1 rounded-sm px-3 text-sm font-medium transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
            selected ? "text-foreground" : "text-muted-foreground hover:text-foreground"
          ),
          children: [
            /* @__PURE__ */ jsx16(AnimatePresence3, { initial: false, children: selected && /* @__PURE__ */ jsx16(
              motion5.span,
              {
                "aria-hidden": true,
                className: "absolute inset-0 rounded-sm bg-background shadow-sm",
                initial: { opacity: 0, scale: 0.94 },
                animate: { opacity: 1, scale: 1 },
                exit: { opacity: 0, scale: 0.94 },
                transition: { duration: 0.18, ease: "easeOut" }
              },
              "active"
            ) }),
            /* @__PURE__ */ jsx16("span", { className: "relative", children: option.label })
          ]
        },
        option.value
      );
    }) }),
    field.description && /* @__PURE__ */ jsx16("p", { className: "text-xs text-muted-foreground", children: field.description })
  ] });
}

// src/react/ui/input.tsx
import * as React7 from "react";
import { jsx as jsx17 } from "react/jsx-runtime";
var Input = React7.forwardRef(
  ({ className, type, ...props }, ref) => {
    return /* @__PURE__ */ jsx17(
      "input",
      {
        type,
        className: cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          (type === "date" || type === "time" || type === "datetime-local") && "block",
          className
        ),
        ref,
        ...props
      }
    );
  }
);
Input.displayName = "Input";

// src/react/ui/textarea.tsx
import * as React8 from "react";
import { jsx as jsx18 } from "react/jsx-runtime";
var BaseTextarea = React8.forwardRef(({ className, vim: _vim, ...props }, ref) => /* @__PURE__ */ jsx18(
  "textarea",
  {
    ref,
    className: cn(
      "flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
      className
    ),
    ...props
  }
));
BaseTextarea.displayName = "BaseTextarea";
var Textarea = React8.forwardRef((props, ref) => {
  const { Textarea: Override } = useIntegrationsUi();
  if (Override) return /* @__PURE__ */ jsx18(Override, { ref, ...props });
  return /* @__PURE__ */ jsx18(BaseTextarea, { ref, ...props });
});
Textarea.displayName = "Textarea";

// src/react/central/PublicField.tsx
import { jsx as jsx19, jsxs as jsxs10 } from "react/jsx-runtime";
function FieldLabel({ field, htmlFor }) {
  return /* @__PURE__ */ jsxs10(Label, { htmlFor, children: [
    field.label,
    field.required && /* @__PURE__ */ jsx19("span", { className: "text-destructive", children: " *" }),
    field.unit && /* @__PURE__ */ jsxs10("span", { className: "ml-1 text-xs font-normal text-muted-foreground", children: [
      "(",
      field.unit,
      ")"
    ] })
  ] });
}
function PublicField({ field, value, onChange, disabled }) {
  const inputId = `field-${field.key}`;
  const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
  const description = field.description && /* @__PURE__ */ jsx19("p", { className: "text-xs text-muted-foreground", children: field.description });
  if (field.kind === "boolean") {
    return /* @__PURE__ */ jsxs10("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsx19(Label, { htmlFor: inputId, children: field.label }),
      /* @__PURE__ */ jsxs10("div", { className: "flex h-10 items-center gap-3", children: [
        /* @__PURE__ */ jsx19(Switch, { id: inputId, checked: value === true, onCheckedChange: onChange, disabled }),
        field.description && /* @__PURE__ */ jsx19("span", { className: "text-xs text-muted-foreground", children: field.description })
      ] })
    ] });
  }
  if (field.kind === "segmented") {
    return /* @__PURE__ */ jsx19(SegmentedField, { field, value: text, onChange, disabled });
  }
  if (field.kind === "select") {
    return /* @__PURE__ */ jsxs10("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsx19(FieldLabel, { field, htmlFor: inputId }),
      /* @__PURE__ */ jsxs10(Select, { value: text || String(field.defaultValue ?? ""), onValueChange: onChange, disabled, children: [
        /* @__PURE__ */ jsx19(SelectTrigger, { id: inputId, "aria-label": field.label, children: /* @__PURE__ */ jsx19(SelectValue, {}) }),
        /* @__PURE__ */ jsx19(SelectContent, { children: (field.options ?? []).map((option) => /* @__PURE__ */ jsx19(SelectItem, { value: option.value, children: option.label }, option.value)) })
      ] }),
      description
    ] });
  }
  if (field.kind === "textarea") {
    return /* @__PURE__ */ jsxs10("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsx19(FieldLabel, { field, htmlFor: inputId }),
      /* @__PURE__ */ jsx19(
        Textarea,
        {
          id: inputId,
          rows: 4,
          maxLength: 2e3,
          placeholder: field.placeholder ?? (field.defaultValue !== void 0 ? String(field.defaultValue) : void 0),
          value: text,
          onChange: (event) => onChange(event.target.value),
          disabled
        }
      ),
      description
    ] });
  }
  return /* @__PURE__ */ jsxs10("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsx19(FieldLabel, { field, htmlFor: inputId }),
    /* @__PURE__ */ jsx19(
      Input,
      {
        id: inputId,
        type: field.kind === "number" ? "number" : "text",
        inputMode: field.kind === "number" ? "numeric" : void 0,
        min: field.min,
        max: field.max,
        placeholder: field.placeholder ?? (field.defaultValue !== void 0 ? String(field.defaultValue) : void 0),
        value: text,
        onChange: (event) => onChange(event.target.value),
        disabled,
        className: field.kind === "url" ? "font-mono text-xs" : void 0
      }
    ),
    description
  ] });
}

// src/react/central/TokenField.tsx
import { useState as useState2 } from "react";
import { AnimatePresence as AnimatePresence4, motion as motion6 } from "framer-motion";
import { Check as Check2, Copy, KeyRound, RefreshCcw } from "lucide-react";
import { toast } from "sonner";

// src/react/ui/alert-dialog.tsx
import * as React9 from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { jsx as jsx20, jsxs as jsxs11 } from "react/jsx-runtime";
var AlertDialog = AlertDialogPrimitive.Root;
var AlertDialogPortal = AlertDialogPrimitive.Portal;
var AlertDialogOverlay = React9.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx20(
  AlertDialogPrimitive.Overlay,
  {
    className: cn(
      "fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    ),
    ...props,
    ref
  }
));
AlertDialogOverlay.displayName = AlertDialogPrimitive.Overlay.displayName;
var AlertDialogContent = React9.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxs11(AlertDialogPortal, { container: usePortalContainer(), children: [
  /* @__PURE__ */ jsx20(AlertDialogOverlay, {}),
  /* @__PURE__ */ jsx20(
    AlertDialogPrimitive.Content,
    {
      ref,
      className: cn(
        "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg",
        className
      ),
      ...props
    }
  )
] }));
AlertDialogContent.displayName = AlertDialogPrimitive.Content.displayName;
var AlertDialogHeader = ({
  className,
  ...props
}) => /* @__PURE__ */ jsx20(
  "div",
  {
    className: cn(
      "flex flex-col space-y-2 text-center sm:text-left",
      className
    ),
    ...props
  }
);
AlertDialogHeader.displayName = "AlertDialogHeader";
var AlertDialogFooter = ({
  className,
  ...props
}) => /* @__PURE__ */ jsx20(
  "div",
  {
    className: cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className
    ),
    ...props
  }
);
AlertDialogFooter.displayName = "AlertDialogFooter";
var AlertDialogTitle = React9.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx20(
  AlertDialogPrimitive.Title,
  {
    ref,
    className: cn("text-lg font-semibold", className),
    ...props
  }
));
AlertDialogTitle.displayName = AlertDialogPrimitive.Title.displayName;
var AlertDialogDescription = React9.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx20(
  AlertDialogPrimitive.Description,
  {
    ref,
    className: cn("text-sm text-muted-foreground", className),
    ...props
  }
));
AlertDialogDescription.displayName = AlertDialogPrimitive.Description.displayName;
var AlertDialogAction = React9.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx20(
  AlertDialogPrimitive.Action,
  {
    ref,
    className: cn(buttonVariants(), className),
    ...props
  }
));
AlertDialogAction.displayName = AlertDialogPrimitive.Action.displayName;
var AlertDialogCancel = React9.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx20(
  AlertDialogPrimitive.Cancel,
  {
    ref,
    className: cn(
      buttonVariants({ variant: "outline" }),
      "mt-2 sm:mt-0",
      className
    ),
    ...props
  }
));
AlertDialogCancel.displayName = AlertDialogPrimitive.Cancel.displayName;

// src/react/central/TokenField.tsx
import { jsx as jsx21, jsxs as jsxs12 } from "react/jsx-runtime";
function generateApiToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function TokenField({ field, value, onChange, disabled, hasSavedValue }) {
  const inputId = `field-${field.key}`;
  const [copied, setCopied] = useState2(false);
  const [confirming, setConfirming] = useState2(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Token copiado");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("N\xE3o foi poss\xEDvel copiar o token");
    }
  };
  const regenerate = () => {
    onChange(generateApiToken());
    setConfirming(false);
    toast.info("Novo token gerado. Salve para aplicar.");
  };
  return /* @__PURE__ */ jsxs12("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsxs12(Label, { htmlFor: inputId, className: "flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsx21(KeyRound, { className: "h-3.5 w-3.5 text-muted-foreground" }),
      field.label,
      field.required && /* @__PURE__ */ jsx21("span", { className: "text-destructive", children: "*" })
    ] }),
    /* @__PURE__ */ jsxs12("div", { className: "flex items-center gap-1", children: [
      /* @__PURE__ */ jsx21(
        Input,
        {
          id: inputId,
          value,
          onChange: (event) => onChange(event.target.value),
          disabled,
          spellCheck: false,
          autoComplete: "off",
          className: "font-mono text-xs"
        }
      ),
      /* @__PURE__ */ jsx21(
        IconAction,
        {
          label: "Copiar",
          className: "h-10 w-10",
          onClick: () => void copy(),
          disabled: !value,
          icon: /* @__PURE__ */ jsx21(AnimatePresence4, { mode: "wait", initial: false, children: /* @__PURE__ */ jsx21(
            motion6.span,
            {
              initial: { scale: 0.6, opacity: 0 },
              animate: { scale: 1, opacity: 1 },
              exit: { scale: 0.6, opacity: 0 },
              transition: { duration: 0.15 },
              className: "inline-flex",
              children: copied ? /* @__PURE__ */ jsx21(Check2, { className: "h-4 w-4 text-emerald-600" }) : /* @__PURE__ */ jsx21(Copy, { className: "h-4 w-4" })
            },
            copied ? "ok" : "copy"
          ) })
        }
      ),
      /* @__PURE__ */ jsx21(
        IconAction,
        {
          label: "Gerar novo token",
          className: "h-10 w-10",
          onClick: () => hasSavedValue ? setConfirming(true) : regenerate(),
          disabled,
          icon: /* @__PURE__ */ jsx21(RefreshCcw, { className: "h-4 w-4" })
        }
      )
    ] }),
    field.description && /* @__PURE__ */ jsx21("p", { className: "text-xs text-muted-foreground", children: field.description }),
    /* @__PURE__ */ jsx21(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: /* @__PURE__ */ jsxs12(AlertDialogContent, { children: [
      /* @__PURE__ */ jsxs12(AlertDialogHeader, { children: [
        /* @__PURE__ */ jsx21(AlertDialogTitle, { children: "Gerar novo token?" }),
        /* @__PURE__ */ jsx21(AlertDialogDescription, { children: "Ao salvar, o token atual deixa de funcionar e os clientes que o usam precisar\xE3o receber o novo." })
      ] }),
      /* @__PURE__ */ jsxs12(AlertDialogFooter, { children: [
        /* @__PURE__ */ jsx21(AlertDialogCancel, { children: "Cancelar" }),
        /* @__PURE__ */ jsx21(AlertDialogAction, { onClick: regenerate, children: "Gerar novo token" })
      ] })
    ] }) })
  ] });
}

// src/react/central/detail/PublicFieldsCard.tsx
import { AnimatePresence as AnimatePresence5, motion as motion7 } from "framer-motion";
import { jsx as jsx22, jsxs as jsxs13 } from "react/jsx-runtime";
var conditionalFieldMotion = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.2, ease: "easeOut" }
};
function PublicFieldsCard({ fields, data, publicValues, setPublic, readOnly }) {
  const visibleFields = fields.filter((field) => isPublicFieldVisible(field, fields, publicValues));
  return /* @__PURE__ */ jsx22(motion7.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.05 }, children: /* @__PURE__ */ jsxs13(Card, { children: [
    /* @__PURE__ */ jsxs13(CardHeader, { children: [
      /* @__PURE__ */ jsx22(CardTitle, { className: "text-base", children: "Campos p\xFAblicos" }),
      /* @__PURE__ */ jsx22(CardDescription, { children: "Salvos em texto simples; vis\xEDveis para quem acessa esta integra\xE7\xE3o." })
    ] }),
    /* @__PURE__ */ jsx22(CardContent, { className: FORM_GRID_WIDE, children: /* @__PURE__ */ jsx22(AnimatePresence5, { initial: false, children: visibleFields.map((field) => /* @__PURE__ */ jsx22(motion7.div, { ...conditionalFieldMotion, children: field.kind === "token" ? /* @__PURE__ */ jsx22(
      TokenField,
      {
        field,
        value: String(publicValues[field.key] ?? ""),
        onChange: (value) => setPublic(field.key, value),
        disabled: readOnly,
        hasSavedValue: Boolean(data.publicValues[field.key])
      }
    ) : /* @__PURE__ */ jsx22(
      PublicField,
      {
        field,
        value: publicValues[field.key] ?? "",
        onChange: (value) => setPublic(field.key, value),
        disabled: readOnly
      }
    ) }, field.key)) }) })
  ] }) });
}

// src/react/central/SecretField.tsx
import { AlertTriangle as AlertTriangle2, KeyRound as KeyRound2 } from "lucide-react";

// src/react/ui/secret-value-input.tsx
import { useState as useState3 } from "react";
import { AnimatePresence as AnimatePresence6, motion as motion8 } from "framer-motion";
import { Eraser, Pencil, Undo2 as Undo22 } from "lucide-react";

// src/react/ui/icon-action.tsx
import { Loader2 as Loader22 } from "lucide-react";
import { jsx as jsx23, jsxs as jsxs14 } from "react/jsx-runtime";
function IconAction2({ icon: Icon2, label, disabledReason, onClick, tone = "default", busy, className }) {
  const blocked = Boolean(disabledReason) || Boolean(busy);
  return /* @__PURE__ */ jsx23(TooltipProvider, { delayDuration: 200, children: /* @__PURE__ */ jsxs14(Tooltip, { children: [
    /* @__PURE__ */ jsx23(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx23(
      Button,
      {
        type: "button",
        size: "icon",
        variant: "ghost",
        "aria-label": label,
        "aria-disabled": blocked || void 0,
        "aria-busy": busy || void 0,
        onClick: (event) => {
          event.stopPropagation();
          if (!blocked) onClick();
        },
        className: cn(
          "h-8 w-8 text-muted-foreground hover:text-foreground",
          Boolean(disabledReason) && "cursor-not-allowed opacity-40",
          !disabledReason && tone === "danger" && "text-destructive hover:bg-destructive/10 hover:text-destructive",
          className
        ),
        children: busy ? /* @__PURE__ */ jsx23(Loader22, { className: "h-4 w-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsx23(Icon2, { className: "h-4 w-4", "aria-hidden": true })
      }
    ) }),
    /* @__PURE__ */ jsx23(TooltipContent, { className: "max-w-64 text-xs", children: disabledReason ?? label })
  ] }) });
}

// src/react/ui/secret-value-input.tsx
import { Fragment as Fragment2, jsx as jsx24, jsxs as jsxs15 } from "react/jsx-runtime";
var swap = { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 4 }, transition: { duration: 0.18 } };
function SecretValueInput({ id, label, configured, statusLabel, action, onChange, disabled, editBlockedReason, allowClear = true, initiallyEditing = false, multiline = false }) {
  const [editing, setEditing] = useState3(initiallyEditing);
  const mode = action?.action === "clear" ? "clear" : editing || action?.action === "set" ? "set" : "keep";
  const reset = () => {
    setEditing(false);
    onChange(void 0);
  };
  return /* @__PURE__ */ jsx24(AnimatePresence6, { mode: "wait", initial: false, children: mode === "set" ? /* @__PURE__ */ jsxs15(motion8.div, { ...swap, className: "flex gap-2", children: [
    multiline ? /* @__PURE__ */ jsx24(
      Textarea,
      {
        id,
        vim: false,
        autoComplete: "off",
        spellCheck: false,
        autoFocus: !initiallyEditing,
        rows: 5,
        className: "font-mono text-xs [-webkit-text-security:disc]",
        placeholder: `Cole ${label.toLowerCase()}`,
        value: action?.action === "set" ? action.value : "",
        onChange: (event) => onChange(event.target.value ? { action: "set", value: event.target.value } : void 0),
        disabled
      }
    ) : /* @__PURE__ */ jsx24(
      Input,
      {
        id,
        type: "password",
        autoComplete: "new-password",
        autoFocus: !initiallyEditing,
        placeholder: `Novo valor para ${label.toLowerCase()}`,
        value: action?.action === "set" ? action.value : "",
        onChange: (event) => onChange(event.target.value ? { action: "set", value: event.target.value } : void 0),
        disabled
      }
    ),
    !initiallyEditing && /* @__PURE__ */ jsx24(IconAction2, { label: "Desfazer", icon: Undo22, onClick: reset, className: "h-10 w-10" })
  ] }, "set") : /* @__PURE__ */ jsxs15(
    motion8.div,
    {
      ...swap,
      className: cn("flex h-10 items-center justify-between gap-2 rounded-md border px-3", mode === "clear" ? "border-destructive/40 bg-destructive/5" : "bg-muted/40"),
      children: [
        /* @__PURE__ */ jsx24("span", { className: "flex items-center gap-2 text-sm", children: mode === "clear" ? /* @__PURE__ */ jsx24("span", { className: "text-destructive", children: "Ser\xE1 removido ao salvar" }) : /* @__PURE__ */ jsxs15(Fragment2, { children: [
          /* @__PURE__ */ jsx24("span", { className: cn(configured ? "text-foreground" : "text-muted-foreground"), children: statusLabel }),
          configured && /* @__PURE__ */ jsx24("span", { className: "tracking-widest text-muted-foreground", children: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" })
        ] }) }),
        /* @__PURE__ */ jsx24("span", { className: "-mr-2 flex items-center", children: mode === "clear" ? /* @__PURE__ */ jsx24(IconAction2, { label: "Desfazer", icon: Undo22, onClick: reset }) : /* @__PURE__ */ jsxs15(Fragment2, { children: [
          /* @__PURE__ */ jsx24(
            IconAction2,
            {
              label: configured ? "Substituir" : "Definir",
              icon: Pencil,
              disabledReason: editBlockedReason ?? (disabled ? "Indispon\xEDvel" : null),
              onClick: () => setEditing(true)
            }
          ),
          configured && allowClear && /* @__PURE__ */ jsx24(IconAction2, { label: "Limpar", icon: Eraser, tone: "danger", disabledReason: disabled ? "Indispon\xEDvel" : null, onClick: () => onChange({ action: "clear" }) })
        ] }) })
      ]
    },
    mode
  ) });
}

// src/react/central/SecretField.tsx
import { jsx as jsx25, jsxs as jsxs16 } from "react/jsx-runtime";
var SOURCE_LABEL = {
  db: "Configurado",
  env: "Configurado no .env",
  none: "N\xE3o configurado"
};
function SecretField({ field, state, action, onChange, disabled, encryptionAvailable }) {
  const inputId = `secret-${field.key}`;
  return /* @__PURE__ */ jsxs16("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsxs16(Label, { htmlFor: inputId, className: "flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsx25(KeyRound2, { className: "h-3.5 w-3.5 text-muted-foreground" }),
      field.label,
      field.required && /* @__PURE__ */ jsx25("span", { className: "text-destructive", children: "*" })
    ] }),
    /* @__PURE__ */ jsx25(
      SecretValueInput,
      {
        id: inputId,
        label: field.label,
        configured: state.configured,
        statusLabel: SOURCE_LABEL[state.source],
        action,
        onChange,
        disabled,
        editBlockedReason: encryptionAvailable ? null : "Chave de criptografia ausente no servidor",
        multiline: field.multiline
      }
    ),
    state.unreadable && /* @__PURE__ */ jsxs16("p", { className: "flex items-center gap-1 text-xs text-amber-600", children: [
      /* @__PURE__ */ jsx25(AlertTriangle2, { className: "h-3.5 w-3.5" }),
      " O valor salvo n\xE3o p\xF4de ser lido com a chave atual; defina-o novamente."
    ] }),
    field.description && /* @__PURE__ */ jsx25("p", { className: "text-xs text-muted-foreground", children: field.description })
  ] });
}

// src/react/central/detail/SecretFieldsCard.tsx
import { motion as motion9 } from "framer-motion";
import { jsx as jsx26, jsxs as jsxs17 } from "react/jsx-runtime";
function SecretFieldsCard({ fields, data, draft, setDraft, readOnly }) {
  return /* @__PURE__ */ jsx26(motion9.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.1 }, children: /* @__PURE__ */ jsxs17(Card, { children: [
    /* @__PURE__ */ jsxs17(CardHeader, { children: [
      /* @__PURE__ */ jsx26(CardTitle, { className: "text-base", children: "Campos privados" }),
      /* @__PURE__ */ jsx26(CardDescription, { children: "Criptografados no servidor. O valor salvo nunca \xE9 exibido." })
    ] }),
    /* @__PURE__ */ jsx26(CardContent, { className: FORM_GRID_WIDE, children: fields.map((field) => /* @__PURE__ */ jsx26(
      SecretField,
      {
        field,
        state: data.secrets[field.key] ?? { configured: false, source: "none", unreadable: false },
        action: draft.secrets[field.key],
        onChange: (action) => setDraft({ ...draft, secrets: { ...draft.secrets, [field.key]: action } }),
        disabled: readOnly,
        encryptionAvailable: data.encryptionKeyConfigured
      },
      `${field.key}-${data.updatedAt ?? ""}`
    )) })
  ] }) });
}

// src/react/central/tabs/IntegrationTabs.tsx
import { AnimatePresence as AnimatePresence7, motion as motion10 } from "framer-motion";

// src/react/motion/tab-motion.ts
var tabContentVariants = {
  initial: {
    opacity: 0,
    x: 10
  },
  animate: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.2,
      ease: "easeOut"
    }
  },
  exit: {
    opacity: 0,
    x: -10,
    transition: {
      duration: 0.15,
      ease: "easeIn"
    }
  }
};
var tabMotionProps = {
  variants: tabContentVariants,
  initial: "initial",
  animate: "animate",
  exit: "exit"
};

// src/react/central/tabs/IntegrationTabs.tsx
import { jsx as jsx27, jsxs as jsxs18 } from "react/jsx-runtime";
var TAB_CLASS_NAME = [
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-1.5",
  "text-sm font-medium text-muted-foreground transition-all",
  "hover:bg-background/60 hover:text-foreground",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  "aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:shadow-sm",
  "aria-selected:hover:bg-primary aria-selected:hover:text-primary-foreground"
].join(" ");
function IntegrationTabs({ tabs, active, onSelect, pendingTab, onConfirmDiscard, onCancelDiscard, label, children }) {
  return /* @__PURE__ */ jsxs18("div", { className: "flex flex-col gap-6", children: [
    /* @__PURE__ */ jsx27("div", { role: "tablist", "aria-label": label, className: "flex w-full flex-wrap justify-start gap-1 rounded-xl bg-muted p-1", children: tabs.map(({ id, label: tabLabel, icon: Icon2, badge }) => /* @__PURE__ */ jsxs18(
      "button",
      {
        type: "button",
        role: "tab",
        id: `integration-tab-${id}`,
        "aria-selected": active === id,
        "aria-controls": `integration-panel-${id}`,
        className: TAB_CLASS_NAME,
        onClick: () => onSelect(id),
        children: [
          /* @__PURE__ */ jsx27(Icon2, { className: "h-4 w-4", "aria-hidden": true }),
          tabLabel,
          badge ? /* @__PURE__ */ jsx27("span", { className: "rounded-full bg-background/30 px-1.5 font-mono text-[10px] tabular-nums", children: badge }) : null
        ]
      },
      id
    )) }),
    /* @__PURE__ */ jsx27(AnimatePresence7, { mode: "wait", initial: false, children: /* @__PURE__ */ jsx27(motion10.div, { ...tabMotionProps, role: "tabpanel", id: `integration-panel-${active}`, "aria-labelledby": `integration-tab-${active}`, className: "flex min-w-0 flex-col gap-6", children }, active) }),
    /* @__PURE__ */ jsx27(AlertDialog, { open: pendingTab !== null, onOpenChange: (open) => !open && onCancelDiscard(), children: /* @__PURE__ */ jsxs18(AlertDialogContent, { children: [
      /* @__PURE__ */ jsxs18(AlertDialogHeader, { children: [
        /* @__PURE__ */ jsx27(AlertDialogTitle, { children: "Descartar altera\xE7\xF5es?" }),
        /* @__PURE__ */ jsx27(AlertDialogDescription, { children: "Esta aba tem altera\xE7\xF5es n\xE3o salvas. Ao trocar de aba, elas ser\xE3o descartadas." })
      ] }),
      /* @__PURE__ */ jsxs18(AlertDialogFooter, { children: [
        /* @__PURE__ */ jsx27(AlertDialogCancel, { children: "Cancelar" }),
        /* @__PURE__ */ jsx27(AlertDialogAction, { onClick: onConfirmDiscard, children: "Descartar" })
      ] })
    ] }) })
  ] });
}

// src/react/central/tabs/useIntegrationTab.ts
import { useCallback, useEffect as useEffect2, useState as useState4, useSyncExternalStore } from "react";
var TAB_PARAM = "aba";
var TAB_CHANGE_EVENT = "integration-tab-change";
var SECTION_PARAM = "secao";
function parseTab(search, tabs, fallback, param = TAB_PARAM, aliases) {
  const value = new URLSearchParams(search).get(param);
  if (value && tabs.includes(value)) return value;
  const alias = value ? aliases?.[value] : void 0;
  return alias ? alias.tab : fallback;
}
function canonicalAliasUrl(location, aliases, fallback, param = TAB_PARAM) {
  const params = new URLSearchParams(location.search);
  const value = params.get(param);
  const alias = value ? aliases[value] : void 0;
  if (!alias) return null;
  if (alias.tab === fallback) params.delete(param);
  else params.set(param, alias.tab);
  if (alias.section) params.set(SECTION_PARAM, alias.section);
  const search = params.toString();
  return `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
}
function urlWithTab(location, tab, fallback, param = TAB_PARAM) {
  const params = new URLSearchParams(location.search);
  if (tab === fallback) params.delete(param);
  else params.set(param, tab);
  const search = params.toString();
  return `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
}
function subscribe(onChange) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(TAB_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(TAB_CHANGE_EVENT, onChange);
  };
}
var getSnapshot = () => window.location.search;
var getServerSnapshot = () => "";
function useIntegrationTab(tabs, fallback, hasChanges, discard, param = TAB_PARAM, aliases) {
  const search = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const tab = parseTab(search, tabs, fallback, param, aliases);
  useEffect2(() => {
    if (!aliases) return;
    const next = canonicalAliasUrl(window.location, aliases, fallback, param);
    if (!next) return;
    window.history.replaceState(window.history.state, "", next);
    window.dispatchEvent(new Event(TAB_CHANGE_EVENT));
  }, [aliases, fallback, param, search]);
  const [pendingTab, setPendingTab] = useState4(null);
  const go = useCallback(
    (next) => {
      const url = new URL(urlWithTab(window.location, next, fallback, param), window.location.origin);
      if (param !== SECTION_PARAM) url.searchParams.delete(SECTION_PARAM);
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      window.dispatchEvent(new Event(TAB_CHANGE_EVENT));
    },
    [fallback, param]
  );
  const requestTab = useCallback(
    (next) => {
      if (next === tab) return;
      if (hasChanges) setPendingTab(next);
      else go(next);
    },
    [go, hasChanges, tab]
  );
  const confirmDiscard = useCallback(() => {
    if (!pendingTab) return;
    discard();
    go(pendingTab);
    setPendingTab(null);
  }, [discard, go, pendingTab]);
  return { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard: () => setPendingTab(null) };
}

// src/react/ui/option-tabs.tsx
import { useRef } from "react";
import { Info } from "lucide-react";
import { jsx as jsx28, jsxs as jsxs19 } from "react/jsx-runtime";
function OptionTabs({
  options,
  value,
  onChange,
  id,
  disabled = false,
  size = "sm",
  className,
  ...aria
}) {
  const refs = useRef([]);
  const enabled = options.map((option, index) => ({ option, index })).filter(({ option }) => !disabled && !option.disabled);
  const select = (index) => {
    const option = options[index];
    if (!option || disabled || option.disabled) return;
    onChange(option.value);
    refs.current[index]?.focus();
  };
  const onKeyDown = (event, index) => {
    if (enabled.length === 0) return;
    const position = enabled.findIndex((item) => item.index === index);
    let target;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") target = enabled[(position + 1) % enabled.length]?.index;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") target = enabled[(position - 1 + enabled.length) % enabled.length]?.index;
    else if (event.key === "Home") target = enabled[0]?.index;
    else if (event.key === "End") target = enabled[enabled.length - 1]?.index;
    if (target === void 0) return;
    event.preventDefault();
    select(target);
  };
  const selectedIndex = options.findIndex((option) => option.value === value);
  return /* @__PURE__ */ jsx28(
    "div",
    {
      id,
      role: "radiogroup",
      "aria-label": aria["aria-label"],
      "aria-labelledby": aria["aria-labelledby"],
      "aria-disabled": disabled || void 0,
      className: cn("flex gap-1 rounded-lg bg-muted p-1", disabled && "opacity-60", className),
      children: options.map((option, index) => {
        const isActive = option.value === value;
        const isDisabled = disabled || option.disabled;
        const focusable = selectedIndex >= 0 ? isActive : index === 0;
        const button = /* @__PURE__ */ jsxs19(
          "button",
          {
            ref: (node) => {
              refs.current[index] = node;
            },
            type: "button",
            role: "radio",
            "aria-checked": isActive,
            disabled: isDisabled,
            tabIndex: focusable ? 0 : -1,
            title: option.title,
            "aria-label": option.title,
            onClick: () => select(index),
            onKeyDown: (event) => onKeyDown(event, index),
            className: cn(
              "flex-1 whitespace-nowrap rounded-md font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed",
              option.tooltip && "inline-flex items-center justify-center gap-1.5",
              size === "xs" ? "px-2 py-1 text-[11px]" : size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
              isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            ),
            children: [
              option.label,
              option.tooltip && /* @__PURE__ */ jsx28(Info, { className: "h-3.5 w-3.5 shrink-0 opacity-70", "aria-hidden": true })
            ]
          },
          option.value
        );
        if (!option.tooltip) return button;
        return /* @__PURE__ */ jsx28(TooltipProvider, { delayDuration: 200, children: /* @__PURE__ */ jsxs19(Tooltip, { children: [
          /* @__PURE__ */ jsx28(TooltipTrigger, { asChild: true, children: button }),
          /* @__PURE__ */ jsx28(TooltipContent, { className: "max-w-xs text-xs", children: option.tooltip })
        ] }) }, option.value);
      })
    }
  );
}

// src/react/ui/popover.tsx
import * as React10 from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { jsx as jsx29 } from "react/jsx-runtime";
var Popover = PopoverPrimitive.Root;
var PopoverTrigger = PopoverPrimitive.Trigger;
var PopoverContent = React10.forwardRef(({ className, align = "center", sideOffset = 4, ...props }, ref) => /* @__PURE__ */ jsx29(PopoverPrimitive.Portal, { container: usePortalContainer(), children: /* @__PURE__ */ jsx29(
  PopoverPrimitive.Content,
  {
    ref,
    align,
    sideOffset,
    className: cn(
      "z-50 w-72 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
      className
    ),
    ...props
  }
) }));
PopoverContent.displayName = PopoverPrimitive.Content.displayName;

export {
  setClientRuntime,
  clientRuntime,
  integrationsApi,
  apiUrl,
  isRealtimeAvailable,
  apiErrorMessage,
  appChannel,
  acquireChannel,
  releaseChannel,
  unwrapApi,
  rememberDefinition,
  clientDefinition,
  IntegrationsProvider,
  useIntegrationsContext,
  useIntegrationsUi,
  useIntegrationsRegistry,
  useClientAdapter,
  isCardManagedField,
  findMissingConditionalField,
  SCHEDULE_TIMEZONE,
  SCHEDULE_TYPE_LABELS,
  WEEKDAY_SHORT_LABELS,
  MIN_INTERVAL_SECONDS,
  isSecondsSchedule,
  validateSchedule,
  describeSchedule,
  formatLogTimestamp,
  formatLogLine,
  INTEGRATIONS_QUERY_KEY,
  integrationsListKey,
  integrationDetailKey,
  STATUS_POLL_REALTIME_MS,
  STATUS_POLL_FALLBACK_MS,
  statusPollInterval,
  integrationErrorMessage,
  applyIntegrationHealth,
  useIntegrations,
  useIntegration,
  useUpdateIntegration,
  useRunCronJob,
  useIntegrationName,
  cn,
  Input,
  Label,
  usePortalContainer,
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  OptionTabs,
  buttonVariants,
  Button,
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
  Switch,
  Select,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
  Popover,
  PopoverTrigger,
  PopoverContent,
  IconAction,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  DebugToggleIconButton,
  CHECKING_LABEL,
  IntegrationStatusDot,
  EnvironmentBadge,
  FORM_GRID,
  FORM_GRID_COMPACT,
  FORM_GRID_WIDE,
  draftFrom,
  buildIntegrationPatch,
  cardMotion,
  DetailActions,
  DEBUG_DIALOG_MEDIA_QUERY,
  IntegrationDebugToggleProvider,
  useIntegrationDebugToggle,
  DebugToggleButton,
  DetailHeader,
  GeneralCard,
  Textarea,
  SegmentedField,
  PublicField,
  generateApiToken,
  TokenField,
  PublicFieldsCard,
  SecretField,
  SecretFieldsCard,
  IntegrationTabs,
  TAB_PARAM,
  SECTION_PARAM,
  parseTab,
  canonicalAliasUrl,
  urlWithTab,
  useIntegrationTab
};
