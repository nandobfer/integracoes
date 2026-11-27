"use client";
import {
  useExecuteOperation,
  useExplorerSpec
} from "./chunk-G2FW3F7W.js";
import {
  ClientTokenField
} from "./chunk-HCMXXOVO.js";
import {
  OperationPanel
} from "./chunk-KBBOYEIU.js";
import {
  MethodBadge
} from "./chunk-OGPKNITI.js";
import {
  SchemaTree
} from "./chunk-GL5WUEIP.js";
import {
  IconAction
} from "./chunk-AALYDFFK.js";
import {
  Skeleton
} from "./chunk-MUSBIDLS.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  Card,
  CardContent,
  CardHeader
} from "./chunk-KD6EFCN2.js";
import {
  integrationErrorMessage
} from "./chunk-G3VHPUDQ.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/explorer/IntegrationExplorer.tsx
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ChevronRight, KeyRound, Lock, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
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
  const [open, setOpen] = useState(defaultOpen);
  return /* @__PURE__ */ jsxs(motion.section, { variants: itemMotion, className: "overflow-hidden rounded-lg border", children: [
    /* @__PURE__ */ jsxs(
      "button",
      {
        type: "button",
        onClick: () => setOpen((v) => !v),
        className: "flex w-full items-center gap-2 bg-muted/40 px-3 py-2 text-left transition-colors hover:bg-muted/70",
        "aria-expanded": open,
        children: [
          /* @__PURE__ */ jsx(motion.span, { className: "flex", animate: { rotate: open ? 90 : 0 }, transition: { duration: 0.15 }, children: /* @__PURE__ */ jsx(ChevronRight, { className: "h-4 w-4 text-muted-foreground" }) }),
          /* @__PURE__ */ jsx("span", { className: "font-semibold", children: name }),
          /* @__PURE__ */ jsx("span", { className: "rounded-full bg-background px-2 text-xs text-muted-foreground", children: operations.length }),
          description && /* @__PURE__ */ jsx("span", { className: "min-w-0 truncate text-xs text-muted-foreground", children: description })
        ]
      }
    ),
    /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: open && /* @__PURE__ */ jsx(
      motion.ul,
      {
        initial: { height: 0, opacity: 0 },
        animate: { height: "auto", opacity: 1 },
        exit: { height: 0, opacity: 0 },
        transition: { duration: 0.2, ease: "easeOut" },
        className: "divide-y overflow-hidden",
        children: operations.map((operation) => {
          const expanded = openOperation === operation.key;
          return /* @__PURE__ */ jsxs("li", { children: [
            /* @__PURE__ */ jsxs(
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
                  /* @__PURE__ */ jsx(MethodBadge, { method: operation.method }),
                  /* @__PURE__ */ jsx("span", { className: cn("min-w-0 truncate font-mono text-xs", operation.deprecated && "line-through opacity-60"), children: operation.path }),
                  /* @__PURE__ */ jsx("span", { className: "hidden min-w-0 flex-1 truncate text-xs text-muted-foreground sm:block", children: operation.summary }),
                  operation.deprecated && /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase text-amber-600", children: "obsoleta" }),
                  operation.secured && /* @__PURE__ */ jsx(Lock, { className: "h-3.5 w-3.5 shrink-0 text-muted-foreground", "aria-label": "Exige autentica\xE7\xE3o" })
                ]
              }
            ),
            /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: expanded && /* @__PURE__ */ jsx(
              motion.div,
              {
                initial: { height: 0, opacity: 0 },
                animate: { height: "auto", opacity: 1 },
                exit: { height: 0, opacity: 0 },
                transition: { duration: 0.22, ease: "easeOut" },
                className: "overflow-hidden",
                children: /* @__PURE__ */ jsx("div", { className: "border-t bg-background px-4 py-3", children: renderPanel(operation) })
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
  if (names.length === 0) return /* @__PURE__ */ jsx("p", { className: "py-8 text-center text-sm text-muted-foreground", children: "Nenhum schema encontrado." });
  return /* @__PURE__ */ jsx(motion.ul, { initial: "hidden", animate: "visible", variants: listMotion, className: "space-y-2", children: names.map((name) => {
    const open = selected === name;
    return /* @__PURE__ */ jsxs(motion.li, { variants: itemMotion, className: "overflow-hidden rounded-lg border", id: `schema-${name}`, children: [
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => onSelect(open ? null : name),
          className: "flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/40",
          "aria-expanded": open,
          children: [
            /* @__PURE__ */ jsx(motion.span, { className: "flex", animate: { rotate: open ? 90 : 0 }, transition: { duration: 0.15 }, children: /* @__PURE__ */ jsx(ChevronRight, { className: "h-4 w-4 text-muted-foreground" }) }),
            /* @__PURE__ */ jsx("span", { className: "font-mono text-sm font-medium", children: name }),
            schemas[name].description && /* @__PURE__ */ jsx("span", { className: "min-w-0 truncate text-xs text-muted-foreground", children: schemas[name].description })
          ]
        }
      ),
      /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: open && /* @__PURE__ */ jsx(
        motion.div,
        {
          initial: { height: 0, opacity: 0 },
          animate: { height: "auto", opacity: 1 },
          exit: { height: 0, opacity: 0 },
          transition: { duration: 0.2 },
          className: "overflow-hidden border-t px-3 py-2",
          children: /* @__PURE__ */ jsx(SchemaTree, { node: { ref: name }, schemas, onOpenRef: onSelect })
        }
      ) })
    ] }, name);
  }) });
}
function ExplorerSkeleton() {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-3", role: "status", "aria-label": "Carregando documenta\xE7\xE3o", children: [
    /* @__PURE__ */ jsx(Skeleton, { className: "h-6 w-1/3" }),
    /* @__PURE__ */ jsx(Skeleton, { className: "h-9 w-full" }),
    [0, 1, 2].map((i) => /* @__PURE__ */ jsx(Skeleton, { className: "h-12 w-full" }, i))
  ] });
}
function IntegrationExplorer({ id, integrationName, swaggerUrl, onBack }) {
  const spec = useExplorerSpec(id, swaggerUrl, true);
  const execute = useExecuteOperation(id);
  const [tab, setTab] = useState("operations");
  const [search, setSearch] = useState("");
  const [openOperation, setOpenOperation] = useState(null);
  const [selectedSchema, setSelectedSchema] = useState(null);
  const [reloading, setReloading] = useState(false);
  const [clientToken, setClientToken] = useState("");
  const data = spec.data;
  const operationsByKey = useMemo(() => new Map((data?.spec.operations ?? []).map((op) => [op.key, op])), [data]);
  const visibleKeys = useMemo(
    () => new Set(filterOperations(data?.spec.operations ?? [], search).map((op) => op.key)),
    [data, search]
  );
  const reload = async () => {
    setReloading(true);
    try {
      await spec.reload();
      toast.success("Especifica\xE7\xE3o recarregada");
    } catch (error) {
      toast.error(integrationErrorMessage(error, "N\xE3o foi poss\xEDvel recarregar a especifica\xE7\xE3o"));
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
  return /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { className: "space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2", children: [
        /* @__PURE__ */ jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "-ml-2 h-8", onClick: onBack, children: [
          /* @__PURE__ */ jsx(ArrowLeft, { className: "mr-1.5 h-4 w-4" }),
          " Voltar ao formul\xE1rio"
        ] }),
        /* @__PURE__ */ jsx("div", { className: "ml-auto", children: /* @__PURE__ */ jsx(
          IconAction,
          {
            label: "Recarregar especifica\xE7\xE3o",
            icon: /* @__PURE__ */ jsx(RefreshCw, { className: cn("h-4 w-4", reloading && "animate-spin") }),
            onClick: () => void reload(),
            disabled: reloading || spec.isLoading
          }
        ) })
      ] }),
      data && /* @__PURE__ */ jsxs(motion.div, { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, className: "space-y-1", children: [
        /* @__PURE__ */ jsxs("h2", { className: "flex flex-wrap items-baseline gap-2 text-lg font-semibold", children: [
          data.spec.info.title,
          data.spec.info.version && /* @__PURE__ */ jsxs("span", { className: "rounded bg-muted px-1.5 font-mono text-xs text-muted-foreground", children: [
            "v",
            data.spec.info.version
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "font-mono text-xs font-normal text-muted-foreground", children: [
            "OpenAPI ",
            data.spec.openapi
          ] })
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "truncate font-mono text-[11px] text-muted-foreground", title: data.baseUrl ?? void 0, children: [
          "Base: ",
          data.baseUrl ?? "\u2014"
        ] }),
        /* @__PURE__ */ jsx("p", { className: "flex items-center gap-1.5 text-xs text-muted-foreground", children: data.auth ? data.clientAuthorization ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(KeyRound, { className: "h-3.5 w-3.5 text-primary" }),
          " ",
          data.auth
        ] }) : data.authReady ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(KeyRound, { className: "h-3.5 w-3.5 text-emerald-600" }),
          " Autentica\xE7\xE3o autom\xE1tica: ",
          data.auth
        ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(ShieldAlert, { className: "h-3.5 w-3.5 text-amber-600" }),
          " Credenciais incompletas na integra\xE7\xE3o (",
          data.auth,
          ")"
        ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(ShieldAlert, { className: "h-3.5 w-3.5" }),
          " Sem autentica\xE7\xE3o autom\xE1tica para esta integra\xE7\xE3o"
        ] }) })
      ] }),
      data?.clientAuthorization && /* @__PURE__ */ jsx(ClientTokenField, { value: clientToken, onChange: setClientToken }),
      data && /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center", children: [
        /* @__PURE__ */ jsxs("div", { className: "relative flex-1", children: [
          /* @__PURE__ */ jsx(Search, { className: "absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" }),
          /* @__PURE__ */ jsx(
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
        /* @__PURE__ */ jsx("div", { className: "relative inline-flex rounded-md bg-muted p-1", role: "tablist", children: [
          ["operations", `Opera\xE7\xF5es (${data.spec.operations.length})`],
          ["schemas", `Schemas (${Object.keys(data.spec.schemas).length})`]
        ].map(([value, label]) => /* @__PURE__ */ jsxs(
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
              tab === value && /* @__PURE__ */ jsx(
                motion.span,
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
    /* @__PURE__ */ jsxs(CardContent, { children: [
      spec.isLoading && /* @__PURE__ */ jsx(ExplorerSkeleton, {}),
      spec.isError && /* @__PURE__ */ jsxs(
        motion.div,
        {
          initial: { opacity: 0, y: 6 },
          animate: { opacity: 1, y: 0 },
          className: "flex flex-col items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-6 text-center",
          role: "alert",
          children: [
            /* @__PURE__ */ jsx(ShieldAlert, { className: "h-6 w-6 text-destructive" }),
            /* @__PURE__ */ jsx("p", { className: "text-sm text-destructive", children: integrationErrorMessage(spec.error, "N\xE3o foi poss\xEDvel carregar a documenta\xE7\xE3o") }),
            /* @__PURE__ */ jsx("p", { className: "break-all font-mono text-[11px] text-muted-foreground", children: swaggerUrl }),
            /* @__PURE__ */ jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => void spec.refetch(), children: "Tentar novamente" })
          ]
        }
      ),
      data && /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", children: /* @__PURE__ */ jsx(
        motion.div,
        {
          initial: { opacity: 0, x: tab === "operations" ? -12 : 12 },
          animate: { opacity: 1, x: 0 },
          exit: { opacity: 0, x: tab === "operations" ? -12 : 12 },
          transition: { duration: 0.18 },
          children: tab === "operations" ? data.spec.tags.every((group) => group.operations.every((key) => !visibleKeys.has(key))) ? /* @__PURE__ */ jsx("p", { className: "py-8 text-center text-sm text-muted-foreground", children: data.spec.operations.length === 0 ? "A especifica\xE7\xE3o n\xE3o declara opera\xE7\xF5es." : "Nenhuma opera\xE7\xE3o encontrada." }) : /* @__PURE__ */ jsx(motion.div, { initial: "hidden", animate: "visible", variants: listMotion, className: "space-y-3", children: data.spec.tags.map((group) => {
            const operations = group.operations.filter((key) => visibleKeys.has(key)).map((key) => operationsByKey.get(key)).filter((op) => Boolean(op));
            if (operations.length === 0) return null;
            return /* @__PURE__ */ jsx(
              TagGroup,
              {
                name: group.name,
                description: group.description,
                operations,
                openOperation,
                onToggleOperation: (key) => setOpenOperation((current) => current === key ? null : key),
                defaultOpen: Boolean(search) || data.spec.tags.length <= 3,
                renderPanel: (operation) => /* @__PURE__ */ jsx(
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
          }) }) : /* @__PURE__ */ jsx(SchemasView, { schemas: data.spec.schemas, selected: selectedSchema, onSelect: setSelectedSchema, search })
        },
        tab
      ) })
    ] })
  ] });
}

export {
  filterOperations,
  IntegrationExplorer
};
