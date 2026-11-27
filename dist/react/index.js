"use client";
import {
  isValidPusherClientUrls,
  isValidPusherUrl
} from "../chunk-AMK2MJZY.js";
import {
  ApiDocsCard,
  CONTROL,
  CronJobExtraFields,
  CronJobsCard,
  CronJobsEditor,
  CronsEditorForm,
  MANAGED_SWAGGER_DESCRIPTION,
  SESSION_RETENTION_DAYS_MAX,
  SESSION_RETENTION_DAYS_MIN,
  ScheduleEditor,
  SwaggerDocsField,
  buildInterval,
  clampRetentionDays,
  exploreBlockedReason,
  intervalUnitOf,
  runNowBlockReason,
  switchScheduleType
} from "../chunk-345BUOIX.js";
import {
  Badge,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  IntegrationConsole,
  IntegrationTestDialog,
  SEARCH_HIGHLIGHT_LIMIT,
  SEARCH_OPTIONS,
  Skeleton,
  TableAction,
  dialogPanelMotion,
  formatTestEvent,
  parseNdjsonChunk,
  useIntegrationStatusLive,
  useIntegrationTestStream
} from "../chunk-YSTI3UWZ.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  CHECKING_LABEL,
  Card,
  CardContent,
  CardHeader,
  DEBUG_DIALOG_MEDIA_QUERY,
  DebugToggleButton,
  DebugToggleIconButton,
  DetailActions,
  DetailHeader,
  EnvironmentBadge,
  FORM_GRID_COMPACT,
  FORM_GRID_WIDE,
  GeneralCard,
  INTEGRATIONS_QUERY_KEY,
  IconAction,
  Input,
  IntegrationDebugToggleProvider,
  IntegrationStatusDot,
  IntegrationTabs,
  IntegrationsProvider,
  Label,
  PublicField,
  PublicFieldsCard,
  SECTION_PARAM,
  STATUS_POLL_FALLBACK_MS,
  STATUS_POLL_REALTIME_MS,
  SecretField,
  SecretFieldsCard,
  SegmentedField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TAB_PARAM,
  Textarea,
  TokenField,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  acquireChannel,
  apiErrorMessage,
  apiUrl,
  appChannel,
  applyIntegrationHealth,
  buildIntegrationPatch,
  canonicalAliasUrl,
  cardMotion,
  clientDefinition,
  clientRuntime,
  cn,
  draftFrom,
  findMissingConditionalField,
  formatLogLine,
  generateApiToken,
  integrationDetailKey,
  integrationErrorMessage,
  integrationsApi,
  integrationsListKey,
  isCardManagedField,
  isRealtimeAvailable,
  parseTab,
  releaseChannel,
  rememberDefinition,
  setClientRuntime,
  statusPollInterval,
  unwrapApi,
  urlWithTab,
  useClientAdapter,
  useIntegration,
  useIntegrationDebugToggle,
  useIntegrationName,
  useIntegrationTab,
  useIntegrations,
  useIntegrationsContext,
  useIntegrationsRegistry,
  useIntegrationsUi,
  useRunCronJob,
  useUpdateIntegration,
  validateSchedule
} from "../chunk-CRBQ7IY3.js";
import {
  INTEGRATION_DEBUG_EVENT,
  defineIntegrationClient,
  extendIntegrationClient,
  integrationDebugChannel
} from "../chunk-YPY36ZQM.js";

// src/react/hooks/useDebugLogStream.ts
import { useCallback, useEffect, useRef, useState } from "react";
function lineKey(line) {
  return `${line.ts}|${line.instance ?? ""}|${line.level}|${line.message}`;
}
function useDebugLogStream(source, options) {
  const { enabled } = options;
  const onLinesRef = useRef(options.onLines);
  const sourceRef = useRef(source);
  useEffect(() => {
    onLinesRef.current = options.onLines;
    sourceRef.current = source;
  });
  const seen = useRef(/* @__PURE__ */ new Set());
  const lastTs = useRef(void 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const channel = source.realtime?.channel ?? null;
  const event = source.realtime?.event ?? null;
  const mode = channel ? "realtime" : "manual";
  const accept = useCallback((lines, reset) => {
    if (reset) seen.current.clear();
    const fresh = lines.filter((line) => {
      const key = lineKey(line);
      if (seen.current.has(key)) return false;
      seen.current.add(key);
      return true;
    });
    for (const line of fresh) if (!lastTs.current || line.ts > lastTs.current) lastTs.current = line.ts;
    if (fresh.length > 0 || reset) onLinesRef.current(fresh, reset);
  }, []);
  const refresh = useCallback(
    async (reset = false) => {
      setLoading(true);
      setError(null);
      try {
        const lines = await sourceRef.current.fetch(reset || !lastTs.current ? { limit: 500 } : { after: lastTs.current, limit: 1e3 });
        if (reset) lastTs.current = void 0;
        accept(lines, reset);
      } catch {
        setError("N\xE3o foi poss\xEDvel carregar os logs");
      } finally {
        setLoading(false);
      }
    },
    [accept]
  );
  useEffect(() => {
    if (!enabled) return;
    const initial = setTimeout(() => void refresh(true), 0);
    if (!channel || !event) return () => clearTimeout(initial);
    const subscription = clientRuntime().realtime.acquire(channel);
    const handler = (payload) => {
      const filter = sourceRef.current.accept;
      accept((payload.entries ?? []).filter((line) => !filter || filter(line)), false);
    };
    subscription.bind(event, handler);
    return () => {
      clearTimeout(initial);
      subscription.unbind(event, handler);
      clientRuntime().realtime.release(channel);
    };
  }, [accept, enabled, channel, event, refresh, source.key]);
  return { mode, loading, error, refresh: () => refresh(false), reload: () => refresh(true) };
}

// src/react/hooks/useIntegrationDebugLogs.ts
import { useMemo } from "react";

// src/core/schemas.ts
import { z } from "zod";
var TIME = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Hor\xE1rio inv\xE1lido (HH:mm)");
var scheduleSchema = z.discriminatedUnion("type", [
  // Intervalo em minutos ou, só nas rotinas, em segundos (`seconds`, mínimo 10): exatamente um dos dois.
  z.object({ type: z.literal("interval"), minutes: z.number().int().optional(), seconds: z.number().int().optional() }).refine((value) => value.minutes === void 0 !== (value.seconds === void 0), "Informe o intervalo em minutos ou em segundos"),
  z.object({ type: z.literal("daily"), time: TIME }),
  z.object({ type: z.literal("weekly"), days: z.array(z.number().int()), time: TIME }),
  z.object({ type: z.literal("monthly"), day: z.number().int(), time: TIME })
]).transform((value) => {
  if (value.type !== "interval") return value;
  return value.seconds !== void 0 ? { type: "interval", seconds: value.seconds } : { type: "interval", minutes: value.minutes ?? 0 };
}).superRefine((schedule, ctx) => {
  const error = validateSchedule(schedule);
  if (error) ctx.addIssue({ code: "custom", message: error });
});
var JOB_ID = z.string().trim().min(1, "Informe o identificador da rotina").max(80).regex(/^[a-z0-9][a-z0-9-]*$/, "Use apenas letras min\xFAsculas, n\xFAmeros e h\xEDfen no identificador");
var cronJobSchema = z.object({
  id: JOB_ID,
  label: z.string().trim().min(1, "Informe o nome da rotina").max(120),
  kind: z.enum(["http", "internal"]),
  path: z.string().trim().optional(),
  schedule: scheduleSchema,
  enabled: z.boolean(),
  scope: z.enum(["pending", "all"]).optional(),
  retentionDays: z.number({ message: "Dias sem intera\xE7\xE3o: informe um n\xFAmero" }).int("Dias sem intera\xE7\xE3o: use um n\xFAmero inteiro").min(SESSION_RETENTION_DAYS_MIN, `Dias sem intera\xE7\xE3o: m\xEDnimo ${SESSION_RETENTION_DAYS_MIN}`).max(SESSION_RETENTION_DAYS_MAX, `Dias sem intera\xE7\xE3o: m\xE1ximo ${SESSION_RETENTION_DAYS_MAX}`).optional()
}).superRefine((job, ctx) => {
  if (job.kind === "http" && (!job.path || !job.path.startsWith("/api/"))) {
    ctx.addIssue({ code: "custom", path: ["path"], message: "O caminho deve come\xE7ar com /api/" });
  }
});
var cronJobsSchema = z.array(cronJobSchema).superRefine((jobs, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  for (const [index, job] of jobs.entries()) {
    if (seen.has(job.id)) ctx.addIssue({ code: "custom", path: [index, "id"], message: `Rotina "${job.id}" duplicada` });
    seen.add(job.id);
  }
});
function publicFieldSchema(field) {
  switch (field.kind) {
    case "number": {
      let schema = z.number({ message: `${field.label}: informe um n\xFAmero` });
      if (field.min !== void 0) schema = schema.min(field.min, `${field.label}: m\xEDnimo ${field.min}`);
      if (field.max !== void 0) schema = schema.max(field.max, `${field.label}: m\xE1ximo ${field.max}`);
      return schema;
    }
    case "boolean":
      return z.boolean();
    case "cron-jobs":
      return cronJobsSchema;
    case "url":
      if (field.pusherClientUrls) {
        return z.string().trim().max(500).refine(
          (value) => value === "" || isValidPusherClientUrls(value),
          `${field.label}: informe um ou mais endere\xE7os ws(s)/http(s) separados por v\xEDrgula (ex.: ws://host:6001, wss://dominio/soketi)`
        );
      }
      return z.string().trim().max(500).refine((value) => value === "" || /^(https?|wss?):\/\/[^\s]+$/i.test(value), `${field.label}: URL inv\xE1lida`).refine(
        (value) => value === "" || !field.urlOriginOnly || isValidPusherUrl(value),
        `${field.label}: informe s\xF3 esquema, host e porta (ex.: wss://host:443), sem caminho`
      );
    case "textarea":
      return z.string().trim().max(2e3, `${field.label}: m\xE1ximo de 2000 caracteres`);
    case "select":
    case "segmented": {
      const values = (field.options ?? []).map((option) => option.value);
      return z.string().refine((value) => values.includes(value), `${field.label}: op\xE7\xE3o inv\xE1lida`);
    }
    case "token":
      return z.string().trim().max(500, `${field.label}: m\xE1ximo de 500 caracteres`);
    default:
      return z.string().trim().max(500, `${field.label}: m\xE1ximo de 500 caracteres`);
  }
}
var swaggerUrlSchema = z.string().trim().max(2e3, "Documenta\xE7\xE3o Swagger: m\xE1ximo de 2000 caracteres").refine((value) => value === "" || /^https?:\/\/[^\s]+$/i.test(value), "Documenta\xE7\xE3o Swagger: informe uma URL http(s) v\xE1lida");
var secretActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("set"), value: z.string().min(1, "Informe o novo valor").max(4e3) }),
  z.object({ action: z.literal("clear") })
]);
function buildIntegrationUpdateSchema(def) {
  const publicShape = {};
  for (const field of def.publicFields) if (!isCardManagedField(field)) publicShape[field.key] = publicFieldSchema(field).optional();
  const secretShape = {};
  for (const field of def.secretFields) if (!isCardManagedField(field)) secretShape[field.key] = secretActionSchema.optional();
  return z.object({
    environment: z.enum(["interno", "externo"]).optional(),
    debugMode: z.boolean().optional(),
    swaggerUrl: swaggerUrlSchema.optional(),
    publicValues: z.object(publicShape).strict().optional(),
    secrets: z.object(secretShape).strict().optional()
  }).strict();
}

// src/react/hooks/useIntegrationDebugLogs.ts
function inScope(line, scope) {
  return typeof line.data === "object" && line.data !== null && line.data.scope === scope;
}
function useIntegrationDebugLogs(id, options) {
  const { scope } = options;
  const realtime = isRealtimeAvailable() && (clientDefinition(id)?.streamsDebugOverPusher ?? true);
  const source = useMemo(
    () => ({
      key: `${id}|${scope ?? ""}`,
      fetch: async (params) => (await integrationsApi().get(`/integrations/${id}/logs`, { params: { ...params, ...scope ? { scope } : {} } })).data.data,
      realtime: realtime ? { channel: integrationDebugChannel(id), event: INTEGRATION_DEBUG_EVENT } : null,
      accept: scope ? (line) => inScope(line, scope) : void 0
    }),
    [id, realtime, scope]
  );
  return useDebugLogStream(source, options);
}

// src/react/hooks/useIntegrationExplorer.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
var explorerSpecKey = (id, swaggerUrl) => [INTEGRATIONS_QUERY_KEY, "openapi", id, swaggerUrl];
function useExplorerSpec(id, swaggerUrl, enabled) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: explorerSpecKey(id, swaggerUrl),
    queryFn: async () => {
      const { data } = await integrationsApi().get(`/integrations/${id}/openapi`);
      return data.data;
    },
    enabled: enabled && Boolean(swaggerUrl),
    staleTime: 5 * 6e4,
    retry: false
  });
  const reload = async () => {
    const { data } = await integrationsApi().get(`/integrations/${id}/openapi`, { params: { refresh: 1 } });
    queryClient.setQueryData(explorerSpecKey(id, swaggerUrl), data.data);
    return data.data;
  };
  return { ...query, reload };
}
function useExecuteOperation(id) {
  return useMutation({
    mutationFn: async (input) => {
      const { data } = await integrationsApi().post(`/integrations/${id}/explore`, input);
      return data.data;
    }
  });
}

// src/react/hooks/useMaximizedFrame.ts
import { useEffect as useEffect2, useLayoutEffect } from "react";
import { animate } from "framer-motion";
var DASHBOARD_CONTENT_SELECTOR = "[data-dashboard-content]";
var MAXIMIZE_ENTER = { duration: 0.22, ease: "easeOut" };
var MAXIMIZE_EXIT = { duration: 0.16, ease: "easeIn" };
var GEOMETRY_PROPS = ["position", "top", "left", "width", "height", "max-width", "max-height", "translate", "transform", "z-index", "margin"];
var MAXIMIZED_Z_INDEX = 10;
var APP_HEADER_SELECTOR = "[data-app-header]";
function dashboardContentRect(doc = document) {
  const main = doc.querySelector(DASHBOARD_CONTENT_SELECTOR);
  if (main) {
    const r = main.getBoundingClientRect();
    const header = doc.querySelector(APP_HEADER_SELECTOR)?.getBoundingClientRect();
    const top = header && header.bottom > r.top ? Math.min(header.bottom, r.top + r.height) : r.top;
    return { top, left: r.left, width: r.width, height: r.top + r.height - top };
  }
  const view = doc.defaultView;
  return { top: 0, left: 0, width: view?.innerWidth ?? 0, height: view?.innerHeight ?? 0 };
}
function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}
var MAXIMIZED_ATTR = "data-maximized";
function clearFrame(el) {
  for (const prop of GEOMETRY_PROPS) el.style.removeProperty(prop);
  void el.getBoundingClientRect();
  el.style.removeProperty("transition");
  el.removeAttribute(MAXIMIZED_ATTR);
}
function applyFrame(el, rect) {
  el.setAttribute(MAXIMIZED_ATTR, "");
  el.style.setProperty("transition", "none");
  el.style.setProperty("position", "fixed");
  el.style.setProperty("translate", "none");
  el.style.setProperty("transform", "none");
  el.style.setProperty("margin", "0");
  el.style.setProperty("max-width", "none");
  el.style.setProperty("max-height", "none");
  el.style.setProperty("z-index", String(MAXIMIZED_Z_INDEX));
  el.style.setProperty("top", "0px");
  el.style.setProperty("left", "0px");
  el.style.setProperty("width", `${rect.width}px`);
  el.style.setProperty("height", `${rect.height}px`);
  const origin = el.getBoundingClientRect();
  el.style.setProperty("top", `${rect.top - origin.top}px`);
  el.style.setProperty("left", `${rect.left - origin.left}px`);
}
function useMaximizedFrame(frameRef, maximized) {
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    if (!maximized && !el.hasAttribute(MAXIMIZED_ATTR)) return;
    const reduced = prefersReducedMotion();
    let cancelled = false;
    if (maximized) {
      applyFrame(el, dashboardContentRect(el.ownerDocument));
      if (!reduced) {
        const controls = animate(el, { opacity: [0, 1], scale: [0.97, 1] }, MAXIMIZE_ENTER);
        return () => {
          cancelled = true;
          controls.stop();
        };
      }
      return;
    }
    if (reduced) {
      clearFrame(el);
      return;
    }
    const exit = animate(el, { opacity: [1, 0], scale: [1, 0.97] }, MAXIMIZE_EXIT);
    let enter = null;
    void exit.then(() => {
      if (cancelled) return;
      clearFrame(el);
      enter = animate(el, { opacity: [0, 1], scale: [0.98, 1] }, MAXIMIZE_ENTER);
    });
    return () => {
      cancelled = true;
      exit.stop();
      enter?.stop();
    };
  }, [frameRef, maximized]);
  useEffect2(() => {
    const el = frameRef.current;
    if (!maximized || !el) return;
    const reposition = () => applyFrame(el, dashboardContentRect(el.ownerDocument));
    const main = el.ownerDocument.querySelector(DASHBOARD_CONTENT_SELECTOR);
    const observer = typeof ResizeObserver !== "undefined" && main ? new ResizeObserver(reposition) : null;
    if (main) observer?.observe(main);
    window.addEventListener("resize", reposition);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", reposition);
    };
  }, [frameRef, maximized]);
  useEffect2(() => {
    const el = frameRef.current;
    return () => {
      if (el) {
        clearFrame(el);
        el.style.removeProperty("opacity");
        el.style.removeProperty("scale");
      }
    };
  }, [frameRef]);
}

// src/react/hooks/useMediaQuery.ts
import { useCallback as useCallback2, useSyncExternalStore } from "react";
function useMediaQuery(query) {
  const subscribe = useCallback2(
    (onChange) => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {
      };
      const list = window.matchMedia(query);
      if (typeof list.addEventListener === "function") list.addEventListener("change", onChange);
      else list.addListener?.(onChange);
      return () => {
        if (typeof list.removeEventListener === "function") list.removeEventListener("change", onChange);
        else list.removeListener?.(onChange);
      };
    },
    [query]
  );
  const getSnapshot = useCallback2(
    () => typeof window === "undefined" || typeof window.matchMedia !== "function" ? false : window.matchMedia(query).matches,
    [query]
  );
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
var MOBILE_MEDIA_QUERY = "(max-width: 767px)";
function useIsMobile() {
  return useMediaQuery(MOBILE_MEDIA_QUERY);
}

// src/react/hooks/useScrollViewportHeight.ts
import { useEffect as useEffect3, useState as useState2 } from "react";
function findScrollParent(element) {
  let node = element?.parentElement ?? null;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
    node = node.parentElement;
  }
  return null;
}
function visibleContentHeight(container) {
  const style = getComputedStyle(container);
  const padding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  return Math.max(0, container.clientHeight - padding);
}
function useScrollViewportHeight(ref, enabled = true) {
  const [height, setHeight] = useState2();
  useEffect3(() => {
    if (!enabled) return;
    const container = findScrollParent(ref.current);
    if (!container) return;
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setHeight(visibleContentHeight(container)));
    observer.observe(container);
    return () => observer.disconnect();
  }, [ref, enabled]);
  return enabled ? height : void 0;
}
function useFillViewportHeight(ref, enabled = true, minHeight = 320) {
  const [height, setHeight] = useState2();
  useEffect3(() => {
    if (!enabled) return;
    const element = ref.current;
    const container = findScrollParent(element);
    if (!element || !container || typeof ResizeObserver === "undefined") return;
    const compute = () => {
      const paddingTop = parseFloat(getComputedStyle(container).paddingTop) || 0;
      const offset = element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - paddingTop;
      setHeight(Math.max(minHeight, Math.round(visibleContentHeight(container) - offset)));
    };
    const observer = new ResizeObserver(compute);
    observer.observe(container);
    const page = container.firstElementChild;
    if (page) observer.observe(page);
    compute();
    window.addEventListener("resize", compute);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", compute);
    };
  }, [ref, enabled, minHeight]);
  return enabled ? height : void 0;
}

// src/react/hooks/useTopLevelIntegrations.ts
function useTopLevelIntegrations() {
  const query = useIntegrations();
  const integrations = (query.data ?? []).filter((integration) => !integration.parent);
  useIntegrationStatusLive(integrations.map((integration) => integration.id));
  return { ...query, integrations };
}

// src/react/central/DebugConsoleCloseButton.tsx
import { forwardRef } from "react";
import { X } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var DebugConsoleCloseButton = forwardRef(
  function DebugConsoleCloseButton2({ className, ...props }, ref) {
    return /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
      /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(
        Button,
        {
          ref,
          type: "button",
          variant: "ghost",
          size: "icon",
          className: className ?? "h-8 w-8",
          "aria-label": "Fechar",
          ...props,
          children: /* @__PURE__ */ jsx(X, { className: "h-4 w-4" })
        }
      ) }),
      /* @__PURE__ */ jsx(TooltipContent, { children: "Fechar" })
    ] }) });
  }
);

// src/react/central/DebugLogConsole.tsx
import { useCallback as useCallback3, useRef as useRef2, useState as useState4 } from "react";
import { AnimatePresence, motion as motion2 } from "framer-motion";
import { Maximize2, Minimize2, RefreshCw } from "lucide-react";

// src/react/central/DebugSearchBar.tsx
import { useState as useState3 } from "react";
import { ChevronDown, ChevronUp, Search, X as X2 } from "lucide-react";
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
function isSearchEscape(event) {
  const target = event.target;
  return typeof HTMLInputElement !== "undefined" && target instanceof HTMLInputElement && target.hasAttribute("data-debug-search") && target.value.length > 0;
}
function formatSearchCounter(results, highlightLimit) {
  if (!results) return "";
  if (results.count === 0) return "0/0";
  if (results.index < 0) return results.count >= highlightLimit ? `${highlightLimit}+` : `\u2013/${results.count}`;
  return `${results.index + 1}/${results.count}`;
}
function DebugSearchBar({ onSearch, onClear, results, highlightLimit }) {
  const [term, setTerm] = useState3("");
  const [searchedTerm, setSearchedTerm] = useState3(null);
  const stale = searchedTerm !== null && term.trim() !== searchedTerm;
  const hasResults = !stale && (results?.count ?? 0) > 0;
  const notFound = !stale && searchedTerm !== null && results?.count === 0;
  const run = (direction) => {
    const text = term.trim();
    if (!text) return;
    setSearchedTerm(text);
    onSearch(text, direction);
  };
  const clear = () => {
    setTerm("");
    setSearchedTerm(null);
    onClear();
  };
  const onKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      run(event.shiftKey ? "previous" : "next");
    } else if (event.key === "Escape" && term) {
      event.preventDefault();
      event.stopPropagation();
      clear();
    }
  };
  const counter = stale ? "" : formatSearchCounter(searchedTerm ? results : null, highlightLimit);
  return /* @__PURE__ */ jsxs2("div", { className: "flex items-center gap-1", role: "search", children: [
    /* @__PURE__ */ jsxs2("div", { className: "relative min-w-0 flex-1", children: [
      /* @__PURE__ */ jsx2(Search, { className: "pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }),
      /* @__PURE__ */ jsx2(
        Input,
        {
          value: term,
          onChange: (event) => setTerm(event.target.value),
          onKeyDown,
          placeholder: "Buscar nos logs...",
          "aria-label": "Buscar nos logs",
          "data-debug-search": "",
          className: cn("h-8 pl-8 text-sm", counter ? "pr-24" : term ? "pr-8" : void 0)
        }
      ),
      /* @__PURE__ */ jsxs2("div", { className: "absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1", children: [
        counter && /* @__PURE__ */ jsxs2(
          "span",
          {
            className: cn("text-xs tabular-nums", notFound ? "text-destructive" : "text-muted-foreground"),
            "aria-live": "polite",
            "data-testid": "search-counter",
            children: [
              counter,
              notFound && /* @__PURE__ */ jsx2("span", { className: "sr-only", children: " Nenhuma ocorr\xEAncia" })
            ]
          }
        ),
        term && /* @__PURE__ */ jsx2(
          "button",
          {
            type: "button",
            onClick: clear,
            "aria-label": "Limpar busca",
            className: "rounded p-0.5 text-muted-foreground hover:text-foreground",
            children: /* @__PURE__ */ jsx2(X2, { className: "h-3.5 w-3.5" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsx2(
      IconAction,
      {
        label: "Ocorr\xEAncia anterior (Shift+Enter)",
        icon: /* @__PURE__ */ jsx2(ChevronUp, { className: "h-4 w-4" }),
        onClick: () => run("previous"),
        disabled: !hasResults
      }
    ),
    /* @__PURE__ */ jsx2(
      IconAction,
      {
        label: "Pr\xF3xima ocorr\xEAncia (Enter)",
        icon: /* @__PURE__ */ jsx2(ChevronDown, { className: "h-4 w-4" }),
        onClick: () => run("next"),
        disabled: !hasResults
      }
    )
  ] });
}

// src/react/central/RealtimeIndicator.tsx
import { motion } from "framer-motion";
import { jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
function RealtimeIndicator({ mode }) {
  const live = mode === "realtime";
  return /* @__PURE__ */ jsx3(TooltipProvider, { children: /* @__PURE__ */ jsxs3(Tooltip, { children: [
    /* @__PURE__ */ jsx3(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxs3(
      motion.span,
      {
        initial: { opacity: 0, scale: 0.9 },
        animate: { opacity: 1, scale: 1 },
        className: cn(
          "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
          live ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"
        ),
        tabIndex: 0,
        children: [
          /* @__PURE__ */ jsxs3("span", { className: "relative flex h-2 w-2", children: [
            live && /* @__PURE__ */ jsx3("span", { className: "absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" }),
            /* @__PURE__ */ jsx3("span", { className: cn("relative inline-flex h-2 w-2 rounded-full", live ? "bg-emerald-500" : "bg-slate-400") })
          ] }),
          live ? "Tempo real" : "Sem tempo real"
        ]
      },
      mode
    ) }),
    /* @__PURE__ */ jsx3(TooltipContent, { children: live ? "Novos eventos aparecem automaticamente" : "Tempo real indispon\xEDvel: use Atualizar para buscar novos eventos" })
  ] }) });
}

// src/react/central/DebugLogConsole.tsx
import { jsx as jsx4, jsxs as jsxs4 } from "react/jsx-runtime";
function useDebugTerminal(tag) {
  const consoleRef = useRef2(null);
  const [searchResults, setSearchResults] = useState4(null);
  const search = useCallback3((term, direction) => {
    const found = consoleRef.current?.search(term, direction);
    if (found === false) setSearchResults({ index: -1, count: 0 });
  }, []);
  const clearSearch = useCallback3(() => {
    consoleRef.current?.clearSearch();
    setSearchResults(null);
  }, []);
  const onLines = useCallback3(
    (lines, reset) => {
      if (reset) consoleRef.current?.clear();
      consoleRef.current?.writeLines(lines.map((line) => formatLogLine(line, { tag: tag.toUpperCase() })));
    },
    [tag]
  );
  return { consoleRef, onLines, searchResults, setSearchResults, search, clearSearch };
}
function DebugLogConsole({ terminal, logs, title, description, extraActions, actions, className, consoleClassName, maximized = false, onMaximizedChange, placeholder = "Aguardando eventos de debug..." }) {
  const { mode, loading, error, refresh } = logs;
  const { consoleRef, setSearchResults, search, clearSearch, searchResults } = terminal;
  return /* @__PURE__ */ jsxs4("div", { className: cn("flex min-h-0 flex-col gap-3", className), children: [
    /* @__PURE__ */ jsxs4("div", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsx4("div", { className: "min-w-0 truncate", children: title }),
      /* @__PURE__ */ jsxs4("div", { className: "flex shrink-0 items-center gap-1.5", children: [
        /* @__PURE__ */ jsx4(RealtimeIndicator, { mode }),
        extraActions,
        /* @__PURE__ */ jsx4(TooltipProvider, { children: /* @__PURE__ */ jsxs4(Tooltip, { children: [
          /* @__PURE__ */ jsx4(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx4(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", onClick: () => void refresh(), disabled: loading, "aria-label": "Atualizar", children: /* @__PURE__ */ jsx4(RefreshCw, { className: cn("h-4 w-4", loading && "animate-spin") }) }) }),
          /* @__PURE__ */ jsx4(TooltipContent, { children: "Atualizar" })
        ] }) }),
        onMaximizedChange && /* @__PURE__ */ jsx4(TooltipProvider, { children: /* @__PURE__ */ jsxs4(Tooltip, { children: [
          /* @__PURE__ */ jsx4(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx4(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", onClick: () => onMaximizedChange(!maximized), "aria-label": maximized ? "Restaurar" : "Maximizar", "aria-pressed": maximized, children: maximized ? /* @__PURE__ */ jsx4(Minimize2, { className: "h-4 w-4" }) : /* @__PURE__ */ jsx4(Maximize2, { className: "h-4 w-4" }) }) }),
          /* @__PURE__ */ jsx4(TooltipContent, { children: maximized ? "Restaurar" : "Maximizar" })
        ] }) }),
        actions
      ] })
    ] }),
    description && /* @__PURE__ */ jsx4("div", { className: "-mt-1.5 text-sm text-muted-foreground", children: description }),
    /* @__PURE__ */ jsx4(AnimatePresence, { children: error && /* @__PURE__ */ jsx4(motion2.p, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, className: "text-xs text-destructive", children: error }) }),
    /* @__PURE__ */ jsx4(DebugSearchBar, { onSearch: search, onClear: clearSearch, results: searchResults, highlightLimit: SEARCH_HIGHLIGHT_LIMIT }),
    /* @__PURE__ */ jsx4(IntegrationConsole, { ref: consoleRef, className: cn("min-h-[320px] flex-1", consoleClassName), placeholder, onSearchResults: setSearchResults })
  ] });
}

// src/react/central/DebugLogsDialog.tsx
import { AnimatePresence as AnimatePresence2, motion as motion3 } from "framer-motion";
import { jsx as jsx5 } from "react/jsx-runtime";
function DebugLogsDialog({ openKey, onOpenChange, children }) {
  return /* @__PURE__ */ jsx5(Dialog, { open: openKey !== null, onOpenChange, children: /* @__PURE__ */ jsx5(
    DialogContent,
    {
      className: "max-w-5xl overflow-hidden p-0 [&>button:last-child]:hidden",
      onEscapeKeyDown: (event) => {
        if (isSearchEscape(event)) event.preventDefault();
      },
      children: /* @__PURE__ */ jsx5(AnimatePresence2, { mode: "wait", children: openKey && /* @__PURE__ */ jsx5(motion3.div, { ...dialogPanelMotion, className: "p-6", children }, openKey) })
    }
  ) });
}

// src/react/central/DebugLogsPanel.tsx
import { AnimatePresence as AnimatePresence3, motion as motion4 } from "framer-motion";
import { jsx as jsx6 } from "react/jsx-runtime";
function DebugLogsPanel({ visible, debugHeight, logsCardRef, panelId, testId, children }) {
  return /* @__PURE__ */ jsx6(AnimatePresence3, { children: visible && /* @__PURE__ */ jsx6(
    motion4.aside,
    {
      id: panelId,
      initial: { opacity: 0, x: 32 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: 32 },
      transition: { type: "spring", stiffness: 260, damping: 28 },
      className: "sticky top-0 min-w-0",
      style: { height: debugHeight ? Math.max(debugHeight, 360) : void 0 },
      "data-testid": testId,
      children: /* @__PURE__ */ jsx6(Card, { ref: logsCardRef, className: "flex h-full min-h-[360px] flex-col", children: /* @__PURE__ */ jsx6(CardContent, { className: "flex min-h-0 flex-1 flex-col pt-6", children }) })
    },
    "debug"
  ) });
}

// src/react/central/IntegrationActionDialogs.tsx
import { useState as useState6 } from "react";

// src/react/central/IntegrationDebugConsole.tsx
import { useCallback as useCallback4, useEffect as useEffect4, useRef as useRef3, useState as useState5 } from "react";
import { motion as motion5 } from "framer-motion";
import { PlugZap } from "lucide-react";
import { jsx as jsx7, jsxs as jsxs5 } from "react/jsx-runtime";
var TEST_REFRESH_DELAY_MS = 800;
function IntegrationDebugConsole({ integrationId, title, description, actions, className, consoleClassName, maximized = false, onMaximizedChange, scope, onTest }) {
  const name = useIntegrationName(integrationId);
  const terminal = useDebugTerminal(name);
  const logs = useIntegrationDebugLogs(integrationId, { enabled: true, onLines: terminal.onLines, scope });
  const refreshRef = useRef3(logs.refresh);
  useEffect4(() => {
    refreshRef.current = logs.refresh;
  });
  const refreshTimer = useRef3(null);
  useEffect4(() => () => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
  }, []);
  const ignoreStreamEvent = useCallback4(() => {
  }, []);
  const { state: testState, start: startTest } = useIntegrationTestStream(integrationId, ignoreStreamEvent);
  const [customTesting, setCustomTesting] = useState5(false);
  const testing = testState === "running" || customTesting;
  const runTest = useCallback4(async () => {
    if (onTest) {
      setCustomTesting(true);
      await onTest().catch(() => void 0);
      setCustomTesting(false);
    } else {
      await startTest();
    }
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => void refreshRef.current(), TEST_REFRESH_DELAY_MS);
  }, [onTest, startTest]);
  return /* @__PURE__ */ jsx7(
    DebugLogConsole,
    {
      terminal,
      logs,
      title,
      description,
      actions,
      className,
      consoleClassName,
      maximized,
      onMaximizedChange,
      extraActions: /* @__PURE__ */ jsx7(TooltipProvider, { children: /* @__PURE__ */ jsxs5(Tooltip, { children: [
        /* @__PURE__ */ jsx7(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx7(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", onClick: () => void runTest(), disabled: testing, "aria-label": "Testar conex\xE3o", children: /* @__PURE__ */ jsx7(motion5.span, { className: "flex", animate: testing ? { rotate: 360 } : { rotate: 0 }, transition: testing ? { repeat: Infinity, duration: 1, ease: "linear" } : { duration: 0.2 }, children: /* @__PURE__ */ jsx7(PlugZap, { className: "h-4 w-4" }) }) }) }),
        /* @__PURE__ */ jsx7(TooltipContent, { children: testing ? "Testando conex\xE3o..." : "Testar conex\xE3o" })
      ] }) })
    }
  );
}

// src/react/central/IntegrationDebugDialog.tsx
import { jsx as jsx8, jsxs as jsxs6 } from "react/jsx-runtime";
function IntegrationDebugDialog({ integrationId, onOpenChange }) {
  return /* @__PURE__ */ jsx8(DebugLogsDialog, { openKey: integrationId, onOpenChange, children: integrationId && /* @__PURE__ */ jsx8(
    IntegrationDebugConsole,
    {
      integrationId,
      consoleClassName: "h-[60vh]",
      title: /* @__PURE__ */ jsx8(IntegrationDebugTitle, { integrationId }),
      description: /* @__PURE__ */ jsx8(DialogDescription, { children: "Chamadas, eventos e etapas da integra\xE7\xE3o, iguais aos do console do servidor." }),
      actions: /* @__PURE__ */ jsx8(DialogClose, { asChild: true, children: /* @__PURE__ */ jsx8(DebugConsoleCloseButton, {}) })
    }
  ) });
}
function IntegrationDebugTitle({ integrationId }) {
  return /* @__PURE__ */ jsxs6(DialogTitle, { children: [
    "Logs \u2014 ",
    useIntegrationName(integrationId)
  ] });
}

// src/react/central/IntegrationActionDialogs.tsx
import { Fragment, jsx as jsx9, jsxs as jsxs7 } from "react/jsx-runtime";
function useIntegrationActionDialogs() {
  const [testing, setTesting] = useState6(null);
  const [debugging, setDebugging] = useState6(null);
  return { testing, debugging, openTest: setTesting, openDebug: setDebugging, closeTest: () => setTesting(null), closeDebug: () => setDebugging(null) };
}
function IntegrationActionDialogs({ state }) {
  return /* @__PURE__ */ jsxs7(Fragment, { children: [
    /* @__PURE__ */ jsx9(IntegrationTestDialog, { integrationId: state.testing, onOpenChange: (open) => !open && state.closeTest() }),
    /* @__PURE__ */ jsx9(IntegrationDebugDialog, { integrationId: state.debugging, onOpenChange: (open) => !open && state.closeDebug() })
  ] });
}

// src/react/central/IntegrationDetailPage.tsx
import { Loader2 as Loader22 } from "lucide-react";

// src/react/central/detail/IntegrationEditor.tsx
import { useId, useMemo as useMemo4, useRef as useRef5, useState as useState11 } from "react";
import { AnimatePresence as AnimatePresence7 } from "framer-motion";
import { toast as toast3 } from "sonner";

// src/react/central/detail/EditorForm.tsx
import { motion as motion6 } from "framer-motion";
import { jsx as jsx10, jsxs as jsxs8 } from "react/jsx-runtime";
function EditorForm(props) {
  const { def, data, draft, setDraft, dirty, pending, onSave, onUndo, onExplore } = props;
  const Cards = useClientAdapter(def)?.cards;
  const setPublic = (key, value) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }));
  const secretFields = def.secretFields.filter((field) => !isCardManagedField(field));
  const regularFields = def.publicFields.filter((field) => field.kind !== "cron-jobs" && !field.group);
  const jobsField = def.publicFields.find((field) => field.kind === "cron-jobs");
  return /* @__PURE__ */ jsxs8(
    motion6.form,
    {
      initial: { opacity: 0, x: -24 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -24 },
      transition: { duration: 0.22, ease: "easeOut" },
      className: "flex min-w-0 flex-col gap-6",
      onSubmit: (event) => {
        event.preventDefault();
        if (dirty) void onSave();
      },
      children: [
        /* @__PURE__ */ jsx10(DetailHeader, { def, data, hasAnySecret: def.secretFields.length > 0 }),
        /* @__PURE__ */ jsx10(GeneralCard, { draft, setDraft }),
        /* @__PURE__ */ jsx10(ApiDocsCard, { data, draft, setDraft, dirty, onExplore: onExplore ?? (() => void 0) }),
        Cards && /* @__PURE__ */ jsx10(Cards, { ...props }),
        regularFields.length > 0 && /* @__PURE__ */ jsx10(PublicFieldsCard, { fields: regularFields, data, publicValues: draft.publicValues, setPublic }),
        secretFields.length > 0 && /* @__PURE__ */ jsx10(SecretFieldsCard, { fields: secretFields, data, draft, setDraft }),
        jobsField && /* @__PURE__ */ jsx10(
          CronJobsCard,
          {
            field: jobsField,
            data,
            publicValues: draft.publicValues,
            setPublic,
            canRun: true
          }
        ),
        /* @__PURE__ */ jsx10(DetailActions, { dirty, pending, onUndo })
      ]
    },
    "form"
  );
}

// src/react/central/detail/ExplorerPane.tsx
import { motion as motion10 } from "framer-motion";

// src/react/central/explorer/IntegrationExplorer.tsx
import { useMemo as useMemo3, useState as useState9 } from "react";
import { AnimatePresence as AnimatePresence6, motion as motion9 } from "framer-motion";
import { ArrowLeft, ChevronRight as ChevronRight2, KeyRound as KeyRound2, Lock, RefreshCw as RefreshCw2, Search as Search2, ShieldAlert } from "lucide-react";
import { toast as toast2 } from "sonner";

// src/react/central/explorer/ClientTokenField.tsx
import { KeyRound } from "lucide-react";
import { jsx as jsx11, jsxs as jsxs9 } from "react/jsx-runtime";
function ClientTokenField({ value, onChange }) {
  return /* @__PURE__ */ jsxs9("div", { className: "space-y-1", children: [
    /* @__PURE__ */ jsxs9(Label, { htmlFor: "explorer-client-token", className: "flex items-center gap-1.5 text-xs font-semibold", children: [
      /* @__PURE__ */ jsx11(KeyRound, { className: "h-3.5 w-3.5 text-primary", "aria-hidden": true }),
      " Token de sistema (Authorization: Bearer)"
    ] }),
    /* @__PURE__ */ jsx11(
      Input,
      {
        id: "explorer-client-token",
        type: "password",
        autoComplete: "off",
        value,
        onChange: (event) => onChange(event.target.value),
        placeholder: "mt_sys_\u2026",
        className: "font-mono text-xs"
      }
    )
  ] });
}

// src/react/central/explorer/MethodBadge.tsx
import { jsx as jsx12 } from "react/jsx-runtime";
var METHOD_STYLES = {
  get: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  post: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  put: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  patch: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
  delete: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  head: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  options: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
};
function MethodBadge({ method, className }) {
  return /* @__PURE__ */ jsx12(
    "span",
    {
      className: cn(
        "inline-flex w-16 shrink-0 justify-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide",
        METHOD_STYLES[method],
        className
      ),
      children: method
    }
  );
}
function statusTone(status) {
  if (status >= 500) return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300";
  if (status >= 400) return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
  if (status >= 300) return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
  return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300";
}

// src/react/central/explorer/OperationPanel.tsx
import { useMemo as useMemo2, useState as useState8 } from "react";
import { AnimatePresence as AnimatePresence5, motion as motion8 } from "framer-motion";
import { Check, ChevronDown as ChevronDown2, Copy, Loader2, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";

// src/core/openapi/examples.ts
var MAX_DEPTH = 6;
function resolveSchema(node, schemas) {
  let current = node;
  const seen = /* @__PURE__ */ new Set();
  while (current?.ref) {
    if (seen.has(current.ref)) return void 0;
    seen.add(current.ref);
    const target = schemas[current.ref];
    if (!target) return void 0;
    const { ref: _ref, ...local } = current;
    void _ref;
    current = { ...target, ...local };
  }
  return current;
}
function exampleForFormat(format) {
  switch (format) {
    case "date":
      return "2026-01-31";
    case "date-time":
      return "2026-01-31T12:00:00Z";
    case "time":
      return "12:00:00";
    case "email":
      return "usuario@exemplo.com";
    case "uuid":
      return "00000000-0000-4000-8000-000000000000";
    case "uri":
    case "url":
      return "https://exemplo.com";
    default:
      return "string";
  }
}
function buildExample(node, schemas, depth = 0, seen = /* @__PURE__ */ new Set()) {
  if (!node || depth > MAX_DEPTH) return void 0;
  if (node.ref) {
    if (seen.has(node.ref)) return void 0;
    return buildExample(resolveSchema(node, schemas), schemas, depth + 1, new Set(seen).add(node.ref));
  }
  if (node.example !== void 0) return node.example;
  if (node.default !== void 0) return node.default;
  if (node.enum && node.enum.length > 0) return node.enum[0];
  const alternative = node.oneOf?.[0] ?? node.anyOf?.[0];
  if (alternative && !node.properties) return buildExample(alternative, schemas, depth + 1, seen);
  const type = node.type?.split(" | ")[0];
  if (type === "object" || node.properties) {
    const result = {};
    for (const [key, child] of Object.entries(node.properties ?? {})) {
      const resolved = resolveSchema(child, schemas);
      if (resolved?.readOnly) continue;
      const value = buildExample(child, schemas, depth + 1, seen);
      if (value !== void 0) result[key] = value;
    }
    return result;
  }
  if (type === "array") {
    const item = buildExample(node.items, schemas, depth + 1, seen);
    return item === void 0 ? [] : [item];
  }
  if (type === "integer") return node.minimum ?? 0;
  if (type === "number") return node.minimum ?? 0;
  if (type === "boolean") return false;
  if (type === "string") return exampleForFormat(node.format);
  if (type === "null") return null;
  return void 0;
}
function initialBodyText(example, schema, schemas) {
  const value = example !== void 0 ? example : buildExample(schema, schemas);
  if (value === void 0) return "";
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}
function initialParameterValue(param, schemas) {
  const schema = resolveSchema(param.schema, schemas);
  const value = param.example ?? schema?.default;
  if (value === void 0 || value === null) return "";
  return typeof value === "string" ? value : JSON.stringify(value);
}
function parameterKey(param) {
  return `${param.in}:${param.name}`;
}
function validateParameters(params, values, schemas) {
  const errors = {};
  for (const param of params) {
    const key = parameterKey(param);
    const value = (values[key] ?? "").trim();
    if (value === "") {
      if (param.required) errors[key] = "Obrigat\xF3rio";
      continue;
    }
    const schema = resolveSchema(param.schema, schemas);
    const type = schema?.type?.split(" | ")[0];
    if ((type === "integer" || type === "number") && !Number.isFinite(Number(value))) errors[key] = "Informe um n\xFAmero";
    else if (type === "integer" && !Number.isInteger(Number(value))) errors[key] = "Informe um n\xFAmero inteiro";
    else if (schema?.enum && schema.enum.length > 0 && !schema.enum.map(String).includes(value)) errors[key] = "Valor fora da lista permitida";
  }
  return errors;
}
function splitParameterValues(params, values) {
  const out = { path: {}, query: {}, headers: {} };
  for (const param of params) {
    const value = (values[parameterKey(param)] ?? "").trim();
    if (value === "") continue;
    if (param.in === "path") out.path[param.name] = value;
    else if (param.in === "query") out.query[param.name] = value;
    else out.headers[param.name] = value;
  }
  return out;
}
function jsonError(text) {
  if (text.trim() === "") return null;
  try {
    JSON.parse(text);
    return null;
  } catch (error) {
    return error instanceof Error ? `JSON inv\xE1lido: ${error.message}` : "JSON inv\xE1lido";
  }
}
function describeSchemaType(node) {
  if (!node) return "\u2014";
  if (node.ref) return node.ref;
  if (node.unresolved) return node.unresolved;
  const nullable = node.nullable ? " | null" : "";
  if (node.type === "array") return `array<${describeSchemaType(node.items)}>${nullable}`;
  if (node.oneOf) return `${node.oneOf.map(describeSchemaType).join(" | ")}${nullable}`;
  if (node.anyOf) return `${node.anyOf.map(describeSchemaType).join(" | ")}${nullable}`;
  const base = node.type ?? (node.properties ? "object" : "any");
  return `${base}${node.format ? ` (${node.format})` : ""}${nullable}`;
}

// src/core/openapi/types.ts
var MUTATING_METHODS = ["post", "put", "patch", "delete"];
function isMutatingMethod(method) {
  return MUTATING_METHODS.includes(method);
}

// src/react/central/explorer/SchemaTree.tsx
import { useState as useState7 } from "react";
import { AnimatePresence as AnimatePresence4, motion as motion7 } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { jsx as jsx13, jsxs as jsxs10 } from "react/jsx-runtime";
function childrenOf(node) {
  if (!node) return [];
  if (node.properties) {
    const required = new Set(node.required ?? []);
    return Object.entries(node.properties).map(([key, child]) => ({ label: key, node: child, required: required.has(key) }));
  }
  if (node.items) return [{ label: "[item]", node: node.items }];
  const alternatives = node.oneOf ?? node.anyOf;
  if (alternatives) return alternatives.map((alt, index) => ({ label: alt.title ?? alt.ref ?? `${node.oneOf ? "oneOf" : "anyOf"} ${index + 1}`, node: alt }));
  if (node.additionalProperties && typeof node.additionalProperties === "object") {
    return [{ label: "[chave]", node: node.additionalProperties }];
  }
  return [];
}
function Constraints({ node }) {
  const parts = [];
  if (node.enum) parts.push(`enum: ${node.enum.map((v) => JSON.stringify(v)).join(", ")}`);
  if (node.default !== void 0) parts.push(`padr\xE3o: ${JSON.stringify(node.default)}`);
  if (node.minimum !== void 0) parts.push(`m\xEDn. ${node.minimum}`);
  if (node.maximum !== void 0) parts.push(`m\xE1x. ${node.maximum}`);
  if (node.minLength !== void 0) parts.push(`tam. m\xEDn. ${node.minLength}`);
  if (node.maxLength !== void 0) parts.push(`tam. m\xE1x. ${node.maxLength}`);
  if (node.pattern) parts.push(`padr\xE3o regex: ${node.pattern}`);
  if (parts.length === 0) return null;
  return /* @__PURE__ */ jsx13("p", { className: "font-mono text-[11px] text-muted-foreground", children: parts.join(" \xB7 ") });
}
function SchemaRow({
  label,
  node,
  required,
  schemas,
  onOpenRef,
  depth,
  defaultDepth,
  trail
}) {
  const resolved = resolveSchema(node, schemas);
  const circular = Boolean(node.ref && trail.has(node.ref)) || node.circular;
  const kids = circular ? [] : childrenOf(resolved);
  const [open, setOpen] = useState7(depth < defaultDepth);
  const nextTrail = node.ref ? new Set(trail).add(node.ref) : trail;
  return /* @__PURE__ */ jsxs10("li", { children: [
    /* @__PURE__ */ jsxs10("div", { className: "flex items-start gap-1.5 py-1", children: [
      /* @__PURE__ */ jsx13(
        "button",
        {
          type: "button",
          onClick: () => setOpen((v) => !v),
          disabled: kids.length === 0,
          className: cn("mt-0.5 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted", kids.length === 0 && "invisible"),
          "aria-label": open ? `Recolher ${label}` : `Expandir ${label}`,
          "aria-expanded": open,
          children: /* @__PURE__ */ jsx13(motion7.span, { className: "flex", animate: { rotate: open ? 90 : 0 }, transition: { duration: 0.15 }, children: /* @__PURE__ */ jsx13(ChevronRight, { className: "h-3.5 w-3.5" }) })
        }
      ),
      /* @__PURE__ */ jsxs10("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsxs10("div", { className: "flex flex-wrap items-baseline gap-x-2 gap-y-0.5", children: [
          /* @__PURE__ */ jsx13("span", { className: "font-mono text-xs font-medium", children: label }),
          required && /* @__PURE__ */ jsx13("span", { className: "text-[10px] font-semibold uppercase text-destructive", children: "obrigat\xF3rio" }),
          node.ref && onOpenRef ? /* @__PURE__ */ jsx13("button", { type: "button", onClick: () => onOpenRef(node.ref), className: "font-mono text-xs text-primary hover:underline", children: node.ref }) : /* @__PURE__ */ jsx13("span", { className: "font-mono text-xs text-muted-foreground", children: describeSchemaType(resolved ?? node) }),
          resolved?.readOnly && /* @__PURE__ */ jsx13("span", { className: "text-[10px] uppercase text-muted-foreground", children: "somente leitura" }),
          resolved?.deprecated && /* @__PURE__ */ jsx13("span", { className: "text-[10px] uppercase text-amber-600", children: "obsoleto" }),
          circular && /* @__PURE__ */ jsx13("span", { className: "text-[10px] uppercase text-muted-foreground", children: "refer\xEAncia circular" })
        ] }),
        resolved?.description && /* @__PURE__ */ jsx13("p", { className: "text-xs text-muted-foreground", children: resolved.description }),
        resolved && /* @__PURE__ */ jsx13(Constraints, { node: resolved })
      ] })
    ] }),
    /* @__PURE__ */ jsx13(AnimatePresence4, { initial: false, children: open && kids.length > 0 && /* @__PURE__ */ jsx13(
      motion7.ul,
      {
        initial: { height: 0, opacity: 0 },
        animate: { height: "auto", opacity: 1 },
        exit: { height: 0, opacity: 0 },
        transition: { duration: 0.2, ease: "easeOut" },
        className: "ml-3 overflow-hidden border-l border-border pl-2",
        children: kids.map((kid) => /* @__PURE__ */ jsx13(
          SchemaRow,
          {
            ...kid,
            schemas,
            onOpenRef,
            depth: depth + 1,
            defaultDepth,
            trail: nextTrail
          },
          kid.label
        ))
      }
    ) })
  ] });
}
function SchemaTree({ node, schemas, onOpenRef, defaultDepth = 1 }) {
  if (!node) return /* @__PURE__ */ jsx13("p", { className: "text-xs text-muted-foreground", children: "Sem schema declarado." });
  const resolved = resolveSchema(node, schemas);
  const kids = childrenOf(resolved);
  const trail = new Set(node.ref ? [node.ref] : []);
  if (kids.length === 0) {
    return /* @__PURE__ */ jsxs10("div", { className: "space-y-0.5", children: [
      /* @__PURE__ */ jsx13("span", { className: "font-mono text-xs text-muted-foreground", children: describeSchemaType(resolved ?? node) }),
      resolved?.description && /* @__PURE__ */ jsx13("p", { className: "text-xs text-muted-foreground", children: resolved.description }),
      resolved && /* @__PURE__ */ jsx13(Constraints, { node: resolved })
    ] });
  }
  return /* @__PURE__ */ jsx13("ul", { className: "text-sm", children: kids.map((kid) => /* @__PURE__ */ jsx13(SchemaRow, { ...kid, schemas, onOpenRef, depth: 0, defaultDepth, trail }, kid.label)) });
}

// src/react/central/explorer/OperationPanel.tsx
import { jsx as jsx14, jsxs as jsxs11 } from "react/jsx-runtime";
var LOCATION_LABELS = {
  path: "Caminho",
  query: "Query",
  header: "Cabe\xE7alhos"
};
function isJsonContent(contentType) {
  return Boolean(contentType && /json/i.test(contentType));
}
function prettyBody(body, contentType) {
  if (!isJsonContent(contentType) && !/^\s*[[{]/.test(body)) return body;
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}
function ParameterInput({
  param,
  value,
  error,
  schemas,
  onChange
}) {
  const schema = resolveSchema(param.schema, schemas);
  const inputId = `param-${param.in}-${param.name}`;
  const type = schema?.type?.split(" | ")[0];
  const options = schema?.enum ?? (type === "boolean" ? [true, false] : void 0);
  return /* @__PURE__ */ jsxs11("div", { className: "space-y-1", children: [
    /* @__PURE__ */ jsxs11(Label, { htmlFor: inputId, className: "flex flex-wrap items-baseline gap-x-2", children: [
      /* @__PURE__ */ jsx14("span", { className: "font-mono text-xs", children: param.name }),
      param.required && /* @__PURE__ */ jsx14("span", { className: "text-destructive", children: "*" }),
      /* @__PURE__ */ jsx14("span", { className: "font-mono text-[11px] font-normal text-muted-foreground", children: describeSchemaType(schema ?? param.schema) }),
      param.deprecated && /* @__PURE__ */ jsx14("span", { className: "text-[10px] uppercase text-amber-600", children: "obsoleto" })
    ] }),
    options ? /* @__PURE__ */ jsxs11(Select, { value: value || void 0, onValueChange: onChange, children: [
      /* @__PURE__ */ jsx14(SelectTrigger, { id: inputId, "aria-label": param.name, className: cn("h-9 font-mono text-xs", error && "border-destructive"), children: /* @__PURE__ */ jsx14(SelectValue, { placeholder: "Selecione" }) }),
      /* @__PURE__ */ jsx14(SelectContent, { children: options.map((option) => /* @__PURE__ */ jsx14(SelectItem, { value: String(option), className: "font-mono text-xs", children: String(option) }, String(option))) })
    ] }) : /* @__PURE__ */ jsx14(
      Input,
      {
        id: inputId,
        value,
        onChange: (event) => onChange(event.target.value),
        inputMode: type === "integer" || type === "number" ? "decimal" : void 0,
        placeholder: schema?.format ?? type ?? "",
        "aria-invalid": Boolean(error),
        className: cn("h-9 font-mono text-xs", error && "border-destructive")
      }
    ),
    param.description && /* @__PURE__ */ jsx14("p", { className: "text-xs text-muted-foreground", children: param.description }),
    error && /* @__PURE__ */ jsx14("p", { className: "text-xs text-destructive", children: error })
  ] });
}
function ResponseView({ result }) {
  const [copied, setCopied] = useState8(false);
  const [showHeaders, setShowHeaders] = useState8(false);
  const pretty = useMemo2(() => prettyBody(result.body, result.contentType), [result.body, result.contentType]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pretty);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("N\xE3o foi poss\xEDvel copiar");
    }
  };
  return /* @__PURE__ */ jsxs11(
    motion8.div,
    {
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: 8 },
      transition: { duration: 0.2 },
      className: "space-y-2 rounded-lg border bg-muted/30 p-3",
      "data-testid": "explorer-response",
      children: [
        /* @__PURE__ */ jsxs11("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxs11("span", { className: cn("rounded px-2 py-0.5 font-mono text-xs font-semibold", statusTone(result.status)), children: [
            result.status,
            " ",
            result.statusText
          ] }),
          /* @__PURE__ */ jsxs11("span", { className: "text-xs text-muted-foreground", children: [
            result.latencyMs,
            " ms"
          ] }),
          result.truncated && /* @__PURE__ */ jsx14("span", { className: "text-xs text-amber-600", children: "Resposta truncada em 1 MB" }),
          /* @__PURE__ */ jsxs11("div", { className: "ml-auto flex items-center gap-1", children: [
            /* @__PURE__ */ jsxs11(Button, { type: "button", variant: "ghost", size: "sm", className: "h-7 px-2 text-xs", onClick: () => setShowHeaders((v) => !v), children: [
              "Cabe\xE7alhos",
              /* @__PURE__ */ jsx14(motion8.span, { className: "ml-1 flex", animate: { rotate: showHeaders ? 180 : 0 }, children: /* @__PURE__ */ jsx14(ChevronDown2, { className: "h-3 w-3" }) })
            ] }),
            /* @__PURE__ */ jsxs11(Button, { type: "button", variant: "ghost", size: "sm", className: "h-7 px-2 text-xs", onClick: () => void copy(), "aria-label": "Copiar resposta", children: [
              copied ? /* @__PURE__ */ jsx14(Check, { className: "mr-1 h-3 w-3" }) : /* @__PURE__ */ jsx14(Copy, { className: "mr-1 h-3 w-3" }),
              copied ? "Copiado" : "Copiar"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx14("p", { className: "truncate font-mono text-[11px] text-muted-foreground", title: result.url, children: result.url }),
        /* @__PURE__ */ jsx14(AnimatePresence5, { initial: false, children: showHeaders && /* @__PURE__ */ jsx14(
          motion8.pre,
          {
            initial: { height: 0, opacity: 0 },
            animate: { height: "auto", opacity: 1 },
            exit: { height: 0, opacity: 0 },
            className: "overflow-hidden rounded bg-background p-2 font-mono text-[11px]",
            children: Object.entries(result.headers).map(([name, value]) => `${name}: ${value}`).join("\n") || "(nenhum)"
          }
        ) }),
        /* @__PURE__ */ jsx14("pre", { className: "max-h-96 overflow-auto whitespace-pre-wrap break-all rounded bg-background p-3 font-mono text-xs", children: pretty || /* @__PURE__ */ jsx14("span", { className: "text-muted-foreground", children: "(corpo vazio)" }) })
      ]
    }
  );
}
function OperationPanel({ operation, schemas, integrationName, onOpenSchema, execute, blockedReason }) {
  const initialValues = useMemo2(() => {
    const values2 = {};
    for (const param of operation.parameters) values2[parameterKey(param)] = initialParameterValue(param, schemas);
    return values2;
  }, [operation.parameters, schemas]);
  const initialBody = useMemo2(
    () => operation.requestBody ? initialBodyText(operation.requestBody.example, operation.requestBody.schema, schemas) : "",
    [operation.requestBody, schemas]
  );
  const [values, setValues] = useState8(initialValues);
  const [body, setBody] = useState8(initialBody);
  const [errors, setErrors] = useState8({});
  const [confirming, setConfirming] = useState8(false);
  const [running, setRunning] = useState8(false);
  const [result, setResult] = useState8(null);
  const [failure, setFailure] = useState8(null);
  const bodyIsJson = operation.requestBody ? /json/i.test(operation.requestBody.contentType) : false;
  const bodyError = bodyIsJson ? jsonError(body) : null;
  const mutating = isMutatingMethod(operation.method);
  const grouped = ["path", "query", "header"].map((location) => ({ location, params: operation.parameters.filter((p) => p.in === location) })).filter((group) => group.params.length > 0);
  const run = async () => {
    setConfirming(false);
    setRunning(true);
    setFailure(null);
    try {
      const split = splitParameterValues(operation.parameters, values);
      const response = await execute({
        operation: operation.key,
        ...split,
        body: operation.requestBody && body.trim() !== "" ? body : void 0
      });
      setResult(response);
    } catch (error) {
      setResult(null);
      setFailure(integrationErrorMessage(error, "N\xE3o foi poss\xEDvel executar a opera\xE7\xE3o"));
    } finally {
      setRunning(false);
    }
  };
  const requestRun = () => {
    const nextErrors = validateParameters(operation.parameters, values, schemas);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || bodyError) return;
    if (operation.requestBody?.required && body.trim() === "") {
      setFailure("O corpo da requisi\xE7\xE3o \xE9 obrigat\xF3rio");
      return;
    }
    if (mutating) setConfirming(true);
    else void run();
  };
  return /* @__PURE__ */ jsxs11("div", { className: "space-y-4 pt-1", "data-ctrl-enter-scope": true, children: [
    (operation.description || operation.summary) && /* @__PURE__ */ jsx14("p", { className: "whitespace-pre-line text-sm text-muted-foreground", children: operation.description ?? operation.summary }),
    grouped.map((group) => /* @__PURE__ */ jsxs11("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsx14("h4", { className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: LOCATION_LABELS[group.location] }),
      /* @__PURE__ */ jsx14("div", { className: FORM_GRID_COMPACT, children: group.params.map((param) => {
        const key = parameterKey(param);
        return /* @__PURE__ */ jsx14(
          ParameterInput,
          {
            param,
            value: values[key] ?? "",
            error: errors[key],
            schemas,
            onChange: (value) => {
              setValues((prev) => ({ ...prev, [key]: value }));
              if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
            }
          },
          key
        );
      }) })
    ] }, group.location)),
    operation.requestBody && /* @__PURE__ */ jsxs11("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxs11("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsxs11("h4", { className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: [
          "Corpo ",
          operation.requestBody.required && /* @__PURE__ */ jsx14("span", { className: "text-destructive", children: "*" })
        ] }),
        /* @__PURE__ */ jsx14("span", { className: "font-mono text-[11px] text-muted-foreground", children: operation.requestBody.contentType }),
        /* @__PURE__ */ jsxs11(
          Button,
          {
            type: "button",
            variant: "ghost",
            size: "sm",
            className: "ml-auto h-7 px-2 text-xs",
            onClick: () => setBody(initialBody),
            disabled: body === initialBody,
            children: [
              /* @__PURE__ */ jsx14(RotateCcw, { className: "mr-1 h-3 w-3" }),
              " Restaurar exemplo"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsx14(
        Textarea,
        {
          value: body,
          onChange: (event) => setBody(event.target.value),
          spellCheck: false,
          "aria-label": "Corpo da requisi\xE7\xE3o",
          "aria-invalid": Boolean(bodyError),
          className: cn("min-h-40 font-mono text-xs", bodyError && "border-destructive")
        }
      ),
      bodyError && /* @__PURE__ */ jsx14("p", { className: "text-xs text-destructive", children: bodyError }),
      operation.requestBody.schema && /* @__PURE__ */ jsxs11("details", { className: "rounded-md border p-2 text-sm", children: [
        /* @__PURE__ */ jsx14("summary", { className: "cursor-pointer text-xs font-medium text-muted-foreground", children: "Schema do corpo" }),
        /* @__PURE__ */ jsx14("div", { className: "mt-2", children: /* @__PURE__ */ jsx14(SchemaTree, { node: operation.requestBody.schema, schemas, onOpenRef: onOpenSchema }) })
      ] })
    ] }),
    operation.responses.length > 0 && /* @__PURE__ */ jsxs11("details", { className: "rounded-md border p-2 text-sm", children: [
      /* @__PURE__ */ jsx14("summary", { className: "cursor-pointer text-xs font-medium text-muted-foreground", children: "Respostas documentadas" }),
      /* @__PURE__ */ jsx14("ul", { className: "mt-2 space-y-2", children: operation.responses.map((response) => /* @__PURE__ */ jsxs11("li", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxs11("div", { className: "flex items-baseline gap-2", children: [
          /* @__PURE__ */ jsx14("span", { className: "font-mono text-xs font-semibold", children: response.status }),
          /* @__PURE__ */ jsx14("span", { className: "text-xs text-muted-foreground", children: response.description })
        ] }),
        response.schema && /* @__PURE__ */ jsx14(SchemaTree, { node: response.schema, schemas, onOpenRef: onOpenSchema, defaultDepth: 0 })
      ] }, response.status)) })
    ] }),
    /* @__PURE__ */ jsxs11("div", { className: "flex items-center justify-end gap-2", children: [
      blockedReason && /* @__PURE__ */ jsx14("span", { className: "text-xs text-muted-foreground", children: blockedReason }),
      /* @__PURE__ */ jsxs11(Button, { type: "button", "data-ctrl-enter-submit": true, onClick: requestRun, disabled: running || Boolean(blockedReason), children: [
        running ? /* @__PURE__ */ jsx14(Loader2, { className: "mr-2 h-4 w-4 animate-spin" }) : /* @__PURE__ */ jsx14(Play, { className: "mr-2 h-4 w-4" }),
        "Executar"
      ] })
    ] }),
    /* @__PURE__ */ jsxs11(AnimatePresence5, { mode: "wait", children: [
      failure && /* @__PURE__ */ jsx14(
        motion8.p,
        {
          initial: { opacity: 0, height: 0 },
          animate: { opacity: 1, height: "auto" },
          exit: { opacity: 0, height: 0 },
          className: "rounded-md border border-destructive/40 bg-destructive/5 p-2 text-sm text-destructive",
          role: "alert",
          children: failure
        },
        "failure"
      ),
      result && /* @__PURE__ */ jsx14(ResponseView, { result }, `${result.status}-${result.latencyMs}`)
    ] }),
    /* @__PURE__ */ jsx14(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: /* @__PURE__ */ jsxs11(AlertDialogContent, { children: [
      /* @__PURE__ */ jsxs11(AlertDialogHeader, { children: [
        /* @__PURE__ */ jsxs11(AlertDialogTitle, { children: [
          "Executar ",
          operation.method.toUpperCase(),
          "?"
        ] }),
        /* @__PURE__ */ jsxs11(AlertDialogDescription, { children: [
          "Esta opera\xE7\xE3o pode alterar dados em ",
          integrationName,
          ". A chamada usa as credenciais configuradas na integra\xE7\xE3o e fica registrada na auditoria."
        ] })
      ] }),
      /* @__PURE__ */ jsxs11(AlertDialogFooter, { children: [
        /* @__PURE__ */ jsx14(AlertDialogCancel, { children: "Cancelar" }),
        /* @__PURE__ */ jsx14(AlertDialogAction, { onClick: () => void run(), children: "Executar" })
      ] })
    ] }) })
  ] });
}

// src/react/central/explorer/IntegrationExplorer.tsx
import { Fragment as Fragment2, jsx as jsx15, jsxs as jsxs12 } from "react/jsx-runtime";
function filterOperations(operations, search) {
  const term = search.trim().toLowerCase();
  if (!term) return operations;
  return operations.filter(
    (op) => [op.path, op.summary, op.operationId, op.method, op.description].some((value) => value?.toLowerCase().includes(term))
  );
}
var listMotion = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.03 } }
};
var itemMotion = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0 }
};
function TagGroup({
  name,
  description,
  operations,
  openOperation,
  onToggleOperation,
  renderPanel,
  defaultOpen
}) {
  const [open, setOpen] = useState9(defaultOpen);
  return /* @__PURE__ */ jsxs12(motion9.section, { variants: itemMotion, className: "overflow-hidden rounded-lg border", children: [
    /* @__PURE__ */ jsxs12(
      "button",
      {
        type: "button",
        onClick: () => setOpen((v) => !v),
        className: "flex w-full items-center gap-2 bg-muted/40 px-3 py-2 text-left transition-colors hover:bg-muted/70",
        "aria-expanded": open,
        children: [
          /* @__PURE__ */ jsx15(motion9.span, { className: "flex", animate: { rotate: open ? 90 : 0 }, transition: { duration: 0.15 }, children: /* @__PURE__ */ jsx15(ChevronRight2, { className: "h-4 w-4 text-muted-foreground" }) }),
          /* @__PURE__ */ jsx15("span", { className: "font-semibold", children: name }),
          /* @__PURE__ */ jsx15("span", { className: "rounded-full bg-background px-2 text-xs text-muted-foreground", children: operations.length }),
          description && /* @__PURE__ */ jsx15("span", { className: "min-w-0 truncate text-xs text-muted-foreground", children: description })
        ]
      }
    ),
    /* @__PURE__ */ jsx15(AnimatePresence6, { initial: false, children: open && /* @__PURE__ */ jsx15(
      motion9.ul,
      {
        initial: { height: 0, opacity: 0 },
        animate: { height: "auto", opacity: 1 },
        exit: { height: 0, opacity: 0 },
        transition: { duration: 0.2, ease: "easeOut" },
        className: "divide-y overflow-hidden",
        children: operations.map((operation) => {
          const expanded = openOperation === operation.key;
          return /* @__PURE__ */ jsxs12("li", { children: [
            /* @__PURE__ */ jsxs12(
              "button",
              {
                type: "button",
                onClick: () => onToggleOperation(operation.key),
                className: cn(
                  "flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/40",
                  expanded && "bg-muted/30"
                ),
                "aria-expanded": expanded,
                "data-testid": `operation-${operation.key}`,
                children: [
                  /* @__PURE__ */ jsx15(MethodBadge, { method: operation.method }),
                  /* @__PURE__ */ jsx15("span", { className: cn("min-w-0 truncate font-mono text-xs", operation.deprecated && "line-through opacity-60"), children: operation.path }),
                  /* @__PURE__ */ jsx15("span", { className: "hidden min-w-0 flex-1 truncate text-xs text-muted-foreground sm:block", children: operation.summary }),
                  operation.deprecated && /* @__PURE__ */ jsx15("span", { className: "text-[10px] uppercase text-amber-600", children: "obsoleta" }),
                  operation.secured && /* @__PURE__ */ jsx15(Lock, { className: "h-3.5 w-3.5 shrink-0 text-muted-foreground", "aria-label": "Exige autentica\xE7\xE3o" })
                ]
              }
            ),
            /* @__PURE__ */ jsx15(AnimatePresence6, { initial: false, children: expanded && /* @__PURE__ */ jsx15(
              motion9.div,
              {
                initial: { height: 0, opacity: 0 },
                animate: { height: "auto", opacity: 1 },
                exit: { height: 0, opacity: 0 },
                transition: { duration: 0.22, ease: "easeOut" },
                className: "overflow-hidden",
                children: /* @__PURE__ */ jsx15("div", { className: "border-t bg-background px-4 py-3", children: renderPanel(operation) })
              }
            ) })
          ] }, operation.key);
        })
      }
    ) })
  ] });
}
function SchemasView({
  schemas,
  selected,
  onSelect,
  search
}) {
  const names = Object.keys(schemas).filter((name) => name.toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => a.localeCompare(b));
  if (names.length === 0) return /* @__PURE__ */ jsx15("p", { className: "py-8 text-center text-sm text-muted-foreground", children: "Nenhum schema encontrado." });
  return /* @__PURE__ */ jsx15(motion9.ul, { initial: "hidden", animate: "visible", variants: listMotion, className: "space-y-2", children: names.map((name) => {
    const open = selected === name;
    return /* @__PURE__ */ jsxs12(motion9.li, { variants: itemMotion, className: "overflow-hidden rounded-lg border", id: `schema-${name}`, children: [
      /* @__PURE__ */ jsxs12(
        "button",
        {
          type: "button",
          onClick: () => onSelect(open ? null : name),
          className: "flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/40",
          "aria-expanded": open,
          children: [
            /* @__PURE__ */ jsx15(motion9.span, { className: "flex", animate: { rotate: open ? 90 : 0 }, transition: { duration: 0.15 }, children: /* @__PURE__ */ jsx15(ChevronRight2, { className: "h-4 w-4 text-muted-foreground" }) }),
            /* @__PURE__ */ jsx15("span", { className: "font-mono text-sm font-medium", children: name }),
            schemas[name].description && /* @__PURE__ */ jsx15("span", { className: "min-w-0 truncate text-xs text-muted-foreground", children: schemas[name].description })
          ]
        }
      ),
      /* @__PURE__ */ jsx15(AnimatePresence6, { initial: false, children: open && /* @__PURE__ */ jsx15(
        motion9.div,
        {
          initial: { height: 0, opacity: 0 },
          animate: { height: "auto", opacity: 1 },
          exit: { height: 0, opacity: 0 },
          transition: { duration: 0.2 },
          className: "overflow-hidden border-t px-3 py-2",
          children: /* @__PURE__ */ jsx15(SchemaTree, { node: { ref: name }, schemas, onOpenRef: onSelect })
        }
      ) })
    ] }, name);
  }) });
}
function ExplorerSkeleton() {
  return /* @__PURE__ */ jsxs12("div", { className: "space-y-3", role: "status", "aria-label": "Carregando documenta\xE7\xE3o", children: [
    /* @__PURE__ */ jsx15(Skeleton, { className: "h-6 w-1/3" }),
    /* @__PURE__ */ jsx15(Skeleton, { className: "h-9 w-full" }),
    [0, 1, 2].map((i) => /* @__PURE__ */ jsx15(Skeleton, { className: "h-12 w-full" }, i))
  ] });
}
function IntegrationExplorer({ id, integrationName, swaggerUrl, onBack }) {
  const spec = useExplorerSpec(id, swaggerUrl, true);
  const execute = useExecuteOperation(id);
  const [tab, setTab] = useState9("operations");
  const [search, setSearch] = useState9("");
  const [openOperation, setOpenOperation] = useState9(null);
  const [selectedSchema, setSelectedSchema] = useState9(null);
  const [reloading, setReloading] = useState9(false);
  const [clientToken, setClientToken] = useState9("");
  const data = spec.data;
  const operationsByKey = useMemo3(() => new Map((data?.spec.operations ?? []).map((op) => [op.key, op])), [data]);
  const visibleKeys = useMemo3(
    () => new Set(filterOperations(data?.spec.operations ?? [], search).map((op) => op.key)),
    [data, search]
  );
  const reload = async () => {
    setReloading(true);
    try {
      await spec.reload();
      toast2.success("Especifica\xE7\xE3o recarregada");
    } catch (error) {
      toast2.error(integrationErrorMessage(error, "N\xE3o foi poss\xEDvel recarregar a especifica\xE7\xE3o"));
    } finally {
      setReloading(false);
    }
  };
  const openSchema = (name) => {
    setTab("schemas");
    setSelectedSchema(name);
    setSearch("");
  };
  const blockedReason = data && !data.baseUrl ? "Sem URL base para executar" : void 0;
  return /* @__PURE__ */ jsxs12(Card, { children: [
    /* @__PURE__ */ jsxs12(CardHeader, { className: "space-y-3", children: [
      /* @__PURE__ */ jsxs12("div", { className: "flex items-start gap-2", children: [
        /* @__PURE__ */ jsxs12(Button, { type: "button", variant: "ghost", size: "sm", className: "-ml-2 h-8", onClick: onBack, children: [
          /* @__PURE__ */ jsx15(ArrowLeft, { className: "mr-1.5 h-4 w-4" }),
          " Voltar ao formul\xE1rio"
        ] }),
        /* @__PURE__ */ jsx15("div", { className: "ml-auto", children: /* @__PURE__ */ jsx15(
          IconAction,
          {
            label: "Recarregar especifica\xE7\xE3o",
            icon: /* @__PURE__ */ jsx15(RefreshCw2, { className: cn("h-4 w-4", reloading && "animate-spin") }),
            onClick: () => void reload(),
            disabled: reloading || spec.isLoading
          }
        ) })
      ] }),
      data && /* @__PURE__ */ jsxs12(motion9.div, { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, className: "space-y-1", children: [
        /* @__PURE__ */ jsxs12("h2", { className: "flex flex-wrap items-baseline gap-2 text-lg font-semibold", children: [
          data.spec.info.title,
          data.spec.info.version && /* @__PURE__ */ jsxs12("span", { className: "rounded bg-muted px-1.5 font-mono text-xs text-muted-foreground", children: [
            "v",
            data.spec.info.version
          ] }),
          /* @__PURE__ */ jsxs12("span", { className: "font-mono text-xs font-normal text-muted-foreground", children: [
            "OpenAPI ",
            data.spec.openapi
          ] })
        ] }),
        /* @__PURE__ */ jsxs12("p", { className: "truncate font-mono text-[11px] text-muted-foreground", title: data.baseUrl ?? void 0, children: [
          "Base: ",
          data.baseUrl ?? "\u2014"
        ] }),
        /* @__PURE__ */ jsx15("p", { className: "flex items-center gap-1.5 text-xs text-muted-foreground", children: data.auth ? data.clientAuthorization ? /* @__PURE__ */ jsxs12(Fragment2, { children: [
          /* @__PURE__ */ jsx15(KeyRound2, { className: "h-3.5 w-3.5 text-primary" }),
          " ",
          data.auth
        ] }) : data.authReady ? /* @__PURE__ */ jsxs12(Fragment2, { children: [
          /* @__PURE__ */ jsx15(KeyRound2, { className: "h-3.5 w-3.5 text-emerald-600" }),
          " Autentica\xE7\xE3o autom\xE1tica: ",
          data.auth
        ] }) : /* @__PURE__ */ jsxs12(Fragment2, { children: [
          /* @__PURE__ */ jsx15(ShieldAlert, { className: "h-3.5 w-3.5 text-amber-600" }),
          " Credenciais incompletas na integra\xE7\xE3o (",
          data.auth,
          ")"
        ] }) : /* @__PURE__ */ jsxs12(Fragment2, { children: [
          /* @__PURE__ */ jsx15(ShieldAlert, { className: "h-3.5 w-3.5" }),
          " Sem autentica\xE7\xE3o autom\xE1tica para esta integra\xE7\xE3o"
        ] }) })
      ] }),
      data?.clientAuthorization && /* @__PURE__ */ jsx15(ClientTokenField, { value: clientToken, onChange: setClientToken }),
      data && /* @__PURE__ */ jsxs12("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center", children: [
        /* @__PURE__ */ jsxs12("div", { className: "relative flex-1", children: [
          /* @__PURE__ */ jsx15(Search2, { className: "absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" }),
          /* @__PURE__ */ jsx15(
            Input,
            {
              value: search,
              onChange: (event) => setSearch(event.target.value),
              placeholder: tab === "operations" ? "Buscar opera\xE7\xE3o" : "Buscar schema",
              "aria-label": tab === "operations" ? "Buscar opera\xE7\xE3o" : "Buscar schema",
              className: "h-9 pl-8"
            }
          )
        ] }),
        /* @__PURE__ */ jsx15("div", { className: "relative inline-flex rounded-md bg-muted p-1", role: "tablist", children: [
          ["operations", `Opera\xE7\xF5es (${data.spec.operations.length})`],
          ["schemas", `Schemas (${Object.keys(data.spec.schemas).length})`]
        ].map(([value, label]) => /* @__PURE__ */ jsxs12(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": tab === value,
            onClick: () => {
              setTab(value);
              setSearch("");
            },
            className: cn(
              "relative z-10 rounded-sm px-3 py-1 text-sm font-medium transition-colors",
              tab === value ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            ),
            children: [
              tab === value && /* @__PURE__ */ jsx15(
                motion9.span,
                {
                  initial: { opacity: 0, scale: 0.92 },
                  animate: { opacity: 1, scale: 1 },
                  className: "absolute inset-0 -z-10 rounded-sm bg-background shadow-sm",
                  transition: { type: "spring", stiffness: 400, damping: 30 }
                }
              ),
              label
            ]
          },
          value
        )) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs12(CardContent, { children: [
      spec.isLoading && /* @__PURE__ */ jsx15(ExplorerSkeleton, {}),
      spec.isError && /* @__PURE__ */ jsxs12(
        motion9.div,
        {
          initial: { opacity: 0, y: 6 },
          animate: { opacity: 1, y: 0 },
          className: "flex flex-col items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-6 text-center",
          role: "alert",
          children: [
            /* @__PURE__ */ jsx15(ShieldAlert, { className: "h-6 w-6 text-destructive" }),
            /* @__PURE__ */ jsx15("p", { className: "text-sm text-destructive", children: integrationErrorMessage(spec.error, "N\xE3o foi poss\xEDvel carregar a documenta\xE7\xE3o") }),
            /* @__PURE__ */ jsx15("p", { className: "break-all font-mono text-[11px] text-muted-foreground", children: swaggerUrl }),
            /* @__PURE__ */ jsx15(Button, { type: "button", variant: "outline", size: "sm", onClick: () => void spec.refetch(), children: "Tentar novamente" })
          ]
        }
      ),
      data && /* @__PURE__ */ jsx15(AnimatePresence6, { mode: "wait", children: /* @__PURE__ */ jsx15(
        motion9.div,
        {
          initial: { opacity: 0, x: tab === "operations" ? -12 : 12 },
          animate: { opacity: 1, x: 0 },
          exit: { opacity: 0, x: tab === "operations" ? -12 : 12 },
          transition: { duration: 0.18 },
          children: tab === "operations" ? data.spec.tags.every((group) => group.operations.every((key) => !visibleKeys.has(key))) ? /* @__PURE__ */ jsx15("p", { className: "py-8 text-center text-sm text-muted-foreground", children: data.spec.operations.length === 0 ? "A especifica\xE7\xE3o n\xE3o declara opera\xE7\xF5es." : "Nenhuma opera\xE7\xE3o encontrada." }) : /* @__PURE__ */ jsx15(motion9.div, { initial: "hidden", animate: "visible", variants: listMotion, className: "space-y-3", children: data.spec.tags.map((group) => {
            const operations = group.operations.filter((key) => visibleKeys.has(key)).map((key) => operationsByKey.get(key)).filter((op) => Boolean(op));
            if (operations.length === 0) return null;
            return /* @__PURE__ */ jsx15(
              TagGroup,
              {
                name: group.name,
                description: group.description,
                operations,
                openOperation,
                onToggleOperation: (key) => setOpenOperation((current) => current === key ? null : key),
                defaultOpen: Boolean(search) || data.spec.tags.length <= 3,
                renderPanel: (operation) => /* @__PURE__ */ jsx15(
                  OperationPanel,
                  {
                    operation,
                    schemas: data.spec.schemas,
                    integrationName,
                    onOpenSchema: openSchema,
                    execute: (input) => execute.mutateAsync(
                      data?.clientAuthorization && clientToken.trim() ? { ...input, headers: { ...input.headers, Authorization: `Bearer ${clientToken.trim()}` } } : input
                    ),
                    blockedReason
                  }
                )
              },
              `${group.name}-${search ? "s" : ""}`
            );
          }) }) : /* @__PURE__ */ jsx15(SchemasView, { schemas: data.spec.schemas, selected: selectedSchema, onSelect: setSelectedSchema, search })
        },
        tab
      ) })
    ] })
  ] });
}

// src/react/central/detail/ExplorerPane.tsx
import { jsx as jsx16 } from "react/jsx-runtime";
function ExplorerPane({ id, integrationName, swaggerUrl, onBack }) {
  return /* @__PURE__ */ jsx16(
    motion10.div,
    {
      initial: { opacity: 0, x: 24 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: 24 },
      transition: { duration: 0.22, ease: "easeOut" },
      className: "min-w-0",
      children: /* @__PURE__ */ jsx16(IntegrationExplorer, { id, integrationName, swaggerUrl, onBack })
    },
    "explorer"
  );
}

// src/react/central/detail/LogsPanel.tsx
import { Bug } from "lucide-react";
import { jsx as jsx17, jsxs as jsxs13 } from "react/jsx-runtime";
function LogsPanel({ id, visible, debugHeight, logsCardRef, maximized, onMaximizedChange, onClose, panelId }) {
  return /* @__PURE__ */ jsx17(DebugLogsPanel, { visible, debugHeight, logsCardRef, panelId, testId: "integration-debug-panel", children: /* @__PURE__ */ jsx17(
    IntegrationDebugConsole,
    {
      integrationId: id,
      className: "flex-1",
      consoleClassName: "min-h-0 flex-1",
      maximized,
      onMaximizedChange,
      actions: /* @__PURE__ */ jsx17(DebugConsoleCloseButton, { onClick: onClose }),
      title: /* @__PURE__ */ jsxs13("h2", { className: "flex items-center gap-2 text-base font-semibold", children: [
        /* @__PURE__ */ jsx17(Bug, { className: "h-4 w-4 text-amber-600" }),
        " Logs"
      ] })
    }
  ) });
}

// src/react/central/detail/useLogsMaximized.ts
import { useEffect as useEffect5, useRef as useRef4, useState as useState10 } from "react";
function useLogsMaximized(active) {
  const logsCardRef = useRef4(null);
  const [logsMaximized, setLogsMaximized] = useState10(false);
  if (!active && logsMaximized) setLogsMaximized(false);
  useMaximizedFrame(logsCardRef, logsMaximized && active);
  useEffect5(() => {
    if (!logsMaximized) return;
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || event.defaultPrevented || isSearchEscape(event)) return;
      setLogsMaximized(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [logsMaximized]);
  return { logsCardRef, logsMaximized, setLogsMaximized };
}

// src/react/central/detail/IntegrationEditor.tsx
import { jsx as jsx18, jsxs as jsxs14 } from "react/jsx-runtime";
function IntegrationEditor({ id, data }) {
  const def = data.definition;
  const Editor = useClientAdapter(def)?.editor ?? EditorForm;
  const mutation = useUpdateIntegration(id);
  const [draft, setDraft] = useState11(() => draftFrom(data));
  const [exploring, setExploring] = useState11(false);
  const gridRef = useRef5(null);
  const [debugOpen, setDebugOpen] = useState11(false);
  const [openFor, setOpenFor] = useState11(id);
  if (openFor !== id) {
    setOpenFor(id);
    setDebugOpen(false);
  }
  if (!data.debugMode && debugOpen) setDebugOpen(false);
  const narrow = useMediaQuery(DEBUG_DIALOG_MEDIA_QUERY);
  const columnOpen = debugOpen && !narrow;
  const panelId = useId();
  const debugHeight = useScrollViewportHeight(gridRef, columnOpen);
  const { logsCardRef, logsMaximized, setLogsMaximized } = useLogsMaximized(columnOpen);
  const debugToggle = useMemo4(
    () => ({ available: data.debugMode, open: debugOpen, toggle: () => setDebugOpen((open) => !open), panelId }),
    [data.debugMode, debugOpen, panelId]
  );
  const patch = useMemo4(() => buildIntegrationPatch(def.publicFields, data, draft), [data, def.publicFields, draft]);
  const dirty = Object.keys(patch).length > 0;
  const save = async () => {
    const parsed = buildIntegrationUpdateSchema(def).safeParse(patch);
    if (!parsed.success) {
      toast3.error(parsed.error.issues[0]?.message ?? "Revise os campos destacados");
      return false;
    }
    const missing = findMissingConditionalField(def.publicFields, draft.publicValues, Object.keys(patch.publicValues ?? {}));
    if (missing) {
      toast3.error(`${missing.label}: preenchimento obrigat\xF3rio`);
      return false;
    }
    try {
      const saved = await mutation.mutateAsync(patch);
      setDraft(draftFrom(saved));
      toast3.success(`${def.name} salva`);
      return true;
    } catch (error) {
      toast3.error(integrationErrorMessage(error, "N\xE3o foi poss\xEDvel salvar a integra\xE7\xE3o"));
      return false;
    }
  };
  return /* @__PURE__ */ jsxs14(IntegrationDebugToggleProvider, { value: debugToggle, children: [
    /* @__PURE__ */ jsxs14(
      "div",
      {
        ref: gridRef,
        className: cn(
          "grid items-start gap-6",
          columnOpen && "xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
        ),
        children: [
          /* @__PURE__ */ jsx18(AnimatePresence7, { mode: "wait", initial: false, children: exploring && data.swaggerUrl ? /* @__PURE__ */ jsx18(
            ExplorerPane,
            {
              id,
              integrationName: def.name,
              swaggerUrl: data.swaggerUrl,
              onBack: () => setExploring(false)
            },
            "explorer"
          ) : /* @__PURE__ */ jsx18(
            Editor,
            {
              def,
              data,
              draft,
              setDraft,
              dirty,
              pending: mutation.isPending,
              onSave: save,
              onUndo: () => setDraft(draftFrom(data)),
              onExplore: () => setExploring(true)
            },
            "form"
          ) }),
          /* @__PURE__ */ jsx18(
            LogsPanel,
            {
              id,
              visible: columnOpen,
              debugHeight,
              logsCardRef,
              maximized: logsMaximized,
              onMaximizedChange: setLogsMaximized,
              onClose: () => setDebugOpen(false),
              panelId
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsx18(
      IntegrationDebugDialog,
      {
        integrationId: debugOpen && narrow ? id : null,
        onOpenChange: (open) => !open && setDebugOpen(false)
      }
    )
  ] });
}

// src/react/central/IntegrationDetailPage.tsx
import { jsx as jsx19, jsxs as jsxs15 } from "react/jsx-runtime";
function IntegrationDetailPage({ id }) {
  const { data, isLoading, isError } = useIntegration(id);
  useIntegrationStatusLive([id]);
  if (isLoading) {
    return /* @__PURE__ */ jsxs15("div", { className: "flex min-h-[50vh] items-center justify-center", role: "status", children: [
      /* @__PURE__ */ jsx19(Loader22, { className: "h-8 w-8 animate-spin text-muted-foreground" }),
      /* @__PURE__ */ jsx19("span", { className: "sr-only", children: "Carregando integra\xE7\xE3o..." })
    ] });
  }
  if (isError || !data) {
    return /* @__PURE__ */ jsx19("p", { className: "rounded-lg border border-destructive p-6 text-destructive", children: "Integra\xE7\xE3o n\xE3o encontrada ou sem acesso." });
  }
  return /* @__PURE__ */ jsx19(IntegrationEditor, { id, data });
}

// src/react/central/IntegrationList.tsx
import Link from "next/link.js";
import { motion as motion11 } from "framer-motion";
import { ChevronRight as ChevronRight3 } from "lucide-react";

// src/react/list/CadastroHeader.tsx
import { jsx as jsx20, jsxs as jsxs16 } from "react/jsx-runtime";
var CadastroHeader = ({ title, description, actionLabel, onAction, actionIcon, children }) => {
  return /* @__PURE__ */ jsxs16("div", { className: "flex flex-col gap-4", children: [
    /* @__PURE__ */ jsxs16("div", { className: "flex items-center justify-between", children: [
      /* @__PURE__ */ jsxs16("div", { children: [
        /* @__PURE__ */ jsx20("h1", { className: "text-lg font-semibold md:text-2xl", children: title }),
        /* @__PURE__ */ jsx20("p", { className: "text-sm text-muted-foreground mt-1", children: description })
      ] }),
      actionLabel && onAction && /* @__PURE__ */ jsxs16(Button, { onClick: onAction, className: "h-9 px-4", children: [
        actionIcon && /* @__PURE__ */ jsx20("span", { className: "mr-2", children: actionIcon }),
        actionLabel
      ] })
    ] }),
    children
  ] });
};

// src/react/list/CadastroTableCard.tsx
import { jsx as jsx21 } from "react/jsx-runtime";
var CadastroTableCard = ({ children }) => {
  return /* @__PURE__ */ jsx21(Card, { children: /* @__PURE__ */ jsx21(CardContent, { className: "pt-6", children }) });
};

// src/react/list/CadastroTableSkeleton.tsx
import { jsx as jsx22, jsxs as jsxs17 } from "react/jsx-runtime";
function CadastroTableSkeleton({ columns = 5, rows = 8, className }) {
  return /* @__PURE__ */ jsx22("div", { className: cn("w-full", className), children: /* @__PURE__ */ jsx22("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs17("table", { className: "w-full border-collapse", children: [
    /* @__PURE__ */ jsx22("thead", { children: /* @__PURE__ */ jsx22("tr", { className: "border-b", children: Array.from({ length: columns }).map((_, i) => /* @__PURE__ */ jsx22("th", { className: "text-left p-3 font-medium text-xs uppercase tracking-wider text-muted-foreground", children: /* @__PURE__ */ jsx22(Skeleton, { className: "h-4 w-24 opacity-60" }) }, i)) }) }),
    /* @__PURE__ */ jsx22("tbody", { children: Array.from({ length: rows }).map((_, i) => /* @__PURE__ */ jsx22("tr", { className: "border-b", children: Array.from({ length: columns }).map((_2, j) => /* @__PURE__ */ jsx22("td", { className: "p-3", children: /* @__PURE__ */ jsxs17("div", { className: "flex items-center gap-2", children: [
      j === 0 && /* @__PURE__ */ jsx22(Skeleton, { className: "h-6 w-6 rounded-full" }),
      /* @__PURE__ */ jsx22(Skeleton, { className: cn(
        "h-3",
        j === 0 ? "w-32" : j === columns - 1 ? "w-8 ml-auto" : "w-24"
      ) })
    ] }) }, j)) }, i)) })
  ] }) }) });
}

// src/react/ui/in-development-badge.tsx
import { jsx as jsx23 } from "react/jsx-runtime";
var InDevelopmentBadge = ({ className = "" }) => /* @__PURE__ */ jsx23(
  "span",
  {
    className: `inline-flex items-center rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning ring-1 ring-warning/30 ${className}`,
    title: "Recurso em desenvolvimento",
    children: "Em desenvolvimento"
  }
);

// src/react/central/IntegrationRowActions.tsx
import { jsx as jsx24, jsxs as jsxs18 } from "react/jsx-runtime";
var DEBUG_DISABLED_REASON = "Ative o modo debug na integra\xE7\xE3o para acompanhar os logs";
function IntegrationRowActions({ integration, onTest, onDebug, size }) {
  return /* @__PURE__ */ jsxs18("div", { className: "flex shrink-0 items-center gap-1", children: [
    /* @__PURE__ */ jsx24(TableAction, { type: "test", onClick: onTest, size }),
    /* @__PURE__ */ jsx24(TableAction, { type: "debug", onClick: onDebug, disabled: !integration.debugMode, disabledReason: DEBUG_DISABLED_REASON, size })
  ] });
}

// src/react/central/IntegrationList.tsx
import { jsx as jsx25, jsxs as jsxs19 } from "react/jsx-runtime";
function IntegrationList() {
  const { integrations, isLoading, isError } = useTopLevelIntegrations();
  const inDevelopment = useIntegrationsRegistry().inDevelopment();
  const dialogs = useIntegrationActionDialogs();
  return /* @__PURE__ */ jsxs19("div", { className: "flex flex-col gap-6", children: [
    /* @__PURE__ */ jsx25(
      CadastroHeader,
      {
        title: "Integra\xE7\xF5es",
        description: "Servi\xE7os usados pelo app: status da conex\xE3o, configura\xE7\xE3o e logs de debug"
      }
    ),
    /* @__PURE__ */ jsx25(CadastroTableCard, { children: isLoading ? /* @__PURE__ */ jsx25(CadastroTableSkeleton, { columns: 4, rows: 6 }) : isError ? /* @__PURE__ */ jsx25("p", { className: "p-6 text-center text-sm text-destructive", children: "N\xE3o foi poss\xEDvel carregar as integra\xE7\xF5es." }) : /* @__PURE__ */ jsxs19(
      motion11.ul,
      {
        initial: "hidden",
        animate: "visible",
        variants: { visible: { transition: { staggerChildren: 0.04 } } },
        className: "divide-y",
        children: [
          integrations.map((integration) => /* @__PURE__ */ jsxs19(
            motion11.li,
            {
              variants: { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } },
              transition: { duration: 0.25, ease: "easeOut" },
              className: "flex items-center gap-3 py-3 transition-colors hover:bg-muted/50",
              children: [
                /* @__PURE__ */ jsx25(IntegrationStatusDot, { health: integration.health }),
                /* @__PURE__ */ jsxs19(Link, { href: integration.path, className: "group flex min-w-0 flex-1 items-center gap-3", children: [
                  /* @__PURE__ */ jsxs19("span", { className: "min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxs19("span", { className: "flex flex-wrap items-center gap-2 font-medium", children: [
                      integration.name,
                      /* @__PURE__ */ jsx25(EnvironmentBadge, { environment: integration.environment }),
                      !integration.configured && /* @__PURE__ */ jsx25(Badge, { variant: "outline", className: "text-[10px] font-normal text-muted-foreground", children: "N\xE3o configurado" })
                    ] }),
                    /* @__PURE__ */ jsx25("span", { className: "block truncate text-xs text-muted-foreground", title: integration.description, children: integration.description })
                  ] }),
                  /* @__PURE__ */ jsx25(ChevronRight3, { className: "h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5", "aria-hidden": true })
                ] }),
                /* @__PURE__ */ jsx25(IntegrationRowActions, { integration, onTest: () => dialogs.openTest(integration.id), onDebug: () => dialogs.openDebug(integration.id) })
              ]
            },
            integration.id
          )),
          inDevelopment.map((item) => /* @__PURE__ */ jsxs19(
            motion11.li,
            {
              variants: { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } },
              transition: { duration: 0.25, ease: "easeOut" },
              className: "flex items-center gap-3 py-3 opacity-70",
              "aria-disabled": "true",
              children: [
                /* @__PURE__ */ jsx25("span", { className: "inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground/30", "aria-hidden": true }),
                /* @__PURE__ */ jsxs19("div", { className: "min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsx25("p", { className: "font-medium text-muted-foreground", children: item.name }),
                  /* @__PURE__ */ jsx25("p", { className: "truncate text-xs text-muted-foreground", title: item.description, children: item.description })
                ] }),
                /* @__PURE__ */ jsx25(InDevelopmentBadge, {})
              ]
            },
            item.id
          ))
        ]
      }
    ) }),
    /* @__PURE__ */ jsx25(IntegrationActionDialogs, { state: dialogs })
  ] });
}

// src/react/central/IntegrationsCentral.tsx
import { Loader2 as Loader23 } from "lucide-react";
import { jsx as jsx26, jsxs as jsxs20 } from "react/jsx-runtime";
function IntegrationsCentral({ slug }) {
  const registry = useIntegrationsRegistry();
  const match = registry.match(slug);
  if (!match) return /* @__PURE__ */ jsx26(NotFound, {});
  if (match.kind === "list") return /* @__PURE__ */ jsx26(IntegrationList, {});
  if (match.kind === "redirect") return /* @__PURE__ */ jsx26(NotFound, {});
  if (match.rest.length === 0) return /* @__PURE__ */ jsx26(IntegrationDetailPage, { id: match.id });
  return /* @__PURE__ */ jsx26(IntegrationSubPath, { id: match.id, slug, rest: match.rest });
}
function matchPage(pages, rest) {
  for (const page of pages) {
    const pattern = page.path.split("/").filter(Boolean);
    if (pattern.length !== rest.length) continue;
    const params = {};
    let ok = true;
    for (let index = 0; index < pattern.length; index++) {
      const part = pattern[index];
      if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(rest[index]);
      else if (part !== rest[index]) ok = false;
    }
    if (ok) return { page, params };
  }
  return null;
}
function IntegrationSubPath({ id, slug, rest }) {
  const registry = useIntegrationsRegistry();
  const adapter = useClientAdapter(registry.get(id));
  const found = adapter?.pages ? matchPage(adapter.pages, rest) : null;
  const list = useIntegrations();
  if (found) {
    const Page = found.page.component;
    return /* @__PURE__ */ jsx26(Page, { params: found.params, rest });
  }
  const path = `${registry.basePath}/${slug.join("/")}`;
  const dynamic = list.data?.find((item) => item.path === path);
  if (dynamic) return /* @__PURE__ */ jsx26(IntegrationDetailPage, { id: dynamic.id });
  if (list.isLoading) {
    return /* @__PURE__ */ jsxs20("div", { className: "flex min-h-[50vh] items-center justify-center", role: "status", children: [
      /* @__PURE__ */ jsx26(Loader23, { className: "h-8 w-8 animate-spin text-muted-foreground" }),
      /* @__PURE__ */ jsx26("span", { className: "sr-only", children: "Carregando integra\xE7\xE3o..." })
    ] });
  }
  return /* @__PURE__ */ jsx26(NotFound, {});
}
function NotFound() {
  return /* @__PURE__ */ jsx26("p", { className: "rounded-lg border border-destructive p-6 text-destructive", children: "Integra\xE7\xE3o n\xE3o encontrada ou sem acesso." });
}

// src/react/central/tabs/useLocalTabs.ts
import { useCallback as useCallback5, useState as useState12 } from "react";
function useLocalTabs(fallback, hasChanges, discard) {
  const [tab, setTab] = useState12(fallback);
  const [pendingTab, setPendingTab] = useState12(null);
  const requestTab = useCallback5(
    (next) => {
      if (next === tab) return;
      if (hasChanges) setPendingTab(next);
      else setTab(next);
    },
    [hasChanges, tab]
  );
  const confirmDiscard = useCallback5(() => {
    if (!pendingTab) return;
    discard();
    setTab(pendingTab);
    setPendingTab(null);
  }, [discard, pendingTab]);
  return { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard: () => setPendingTab(null) };
}
export {
  APP_HEADER_SELECTOR,
  ApiDocsCard,
  CHECKING_LABEL,
  CONTROL,
  ClientTokenField,
  CronJobExtraFields,
  CronJobsCard,
  CronJobsEditor,
  CronsEditorForm,
  DASHBOARD_CONTENT_SELECTOR,
  DEBUG_DIALOG_MEDIA_QUERY,
  DEBUG_DISABLED_REASON,
  DebugConsoleCloseButton,
  DebugLogConsole,
  DebugLogsDialog,
  DebugLogsPanel,
  DebugSearchBar,
  DebugToggleButton,
  DebugToggleIconButton,
  DetailActions,
  DetailHeader,
  EditorForm,
  EnvironmentBadge,
  ExplorerPane,
  FORM_GRID_WIDE as FIELD_GRID,
  GeneralCard,
  INTEGRATIONS_QUERY_KEY,
  IconAction,
  IntegrationActionDialogs,
  IntegrationConsole,
  IntegrationDebugConsole,
  IntegrationDebugDialog,
  IntegrationDebugToggleProvider,
  IntegrationDetailPage,
  IntegrationEditor,
  IntegrationExplorer,
  IntegrationList,
  IntegrationRowActions,
  IntegrationStatusDot,
  IntegrationTabs,
  IntegrationTestDialog,
  IntegrationsCentral,
  IntegrationsProvider,
  LogsPanel,
  MANAGED_SWAGGER_DESCRIPTION,
  MAXIMIZED_ATTR,
  MAXIMIZED_Z_INDEX,
  MAXIMIZE_ENTER,
  MAXIMIZE_EXIT,
  MOBILE_MEDIA_QUERY,
  MethodBadge,
  OperationPanel,
  PublicField,
  PublicFieldsCard,
  RealtimeIndicator,
  SEARCH_HIGHLIGHT_LIMIT,
  SEARCH_OPTIONS,
  SECTION_PARAM,
  STATUS_POLL_FALLBACK_MS,
  STATUS_POLL_REALTIME_MS,
  ScheduleEditor,
  SchemaTree,
  SecretField,
  SecretFieldsCard,
  SegmentedField,
  SwaggerDocsField,
  TAB_PARAM,
  TEST_REFRESH_DELAY_MS,
  TokenField,
  acquireChannel,
  apiErrorMessage,
  apiUrl,
  appChannel,
  applyFrame,
  applyIntegrationHealth,
  buildIntegrationPatch,
  buildInterval,
  canonicalAliasUrl,
  cardMotion,
  clampRetentionDays,
  clientDefinition,
  clientRuntime,
  dashboardContentRect,
  defineIntegrationClient,
  draftFrom,
  exploreBlockedReason,
  explorerSpecKey,
  extendIntegrationClient,
  filterOperations,
  findScrollParent,
  formatSearchCounter,
  formatTestEvent,
  generateApiToken,
  integrationDetailKey,
  integrationErrorMessage,
  integrationsApi,
  integrationsListKey,
  intervalUnitOf,
  isRealtimeAvailable,
  isSearchEscape,
  parseNdjsonChunk,
  parseTab,
  prettyBody,
  releaseChannel,
  rememberDefinition,
  runNowBlockReason,
  setClientRuntime,
  statusPollInterval,
  statusTone,
  switchScheduleType,
  unwrapApi,
  urlWithTab,
  useClientAdapter,
  useDebugLogStream,
  useDebugTerminal,
  useExecuteOperation,
  useExplorerSpec,
  useFillViewportHeight,
  useIntegration,
  useIntegrationActionDialogs,
  useIntegrationDebugLogs,
  useIntegrationDebugToggle,
  useIntegrationName,
  useIntegrationStatusLive,
  useIntegrationTab,
  useIntegrationTestStream,
  useIntegrations,
  useIntegrationsContext,
  useIntegrationsRegistry,
  useIntegrationsUi,
  useIsMobile,
  useLocalTabs,
  useLogsMaximized,
  useMaximizedFrame,
  useMediaQuery,
  useRunCronJob,
  useScrollViewportHeight,
  useTopLevelIntegrations,
  useUpdateIntegration,
  visibleContentHeight
};
