"use client";
import {
  statusTone
} from "./chunk-OGPKNITI.js";
import {
  SchemaTree
} from "./chunk-GL5WUEIP.js";
import {
  Textarea
} from "./chunk-ECMSNYW3.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "./chunk-JNEXLWXV.js";
import {
  FORM_GRID_COMPACT
} from "./chunk-FLCLNWN5.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-Q6OH4OCE.js";
import {
  Label
} from "./chunk-O6BIWLBV.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  integrationErrorMessage
} from "./chunk-G3VHPUDQ.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/explorer/OperationPanel.tsx
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Copy, Loader2, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  describeSchemaType,
  initialBodyText,
  initialParameterValue,
  jsonError,
  parameterKey,
  resolveSchema,
  splitParameterValues,
  validateParameters
} from "@nandobfer/integracoes/modules/core/openapi/examples";
import {
  isMutatingMethod
} from "@nandobfer/integracoes/modules/core/openapi/types";
import { jsx, jsxs } from "react/jsx-runtime";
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
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
    /* @__PURE__ */ jsxs(Label, { htmlFor: inputId, className: "flex flex-wrap items-baseline gap-x-2", children: [
      /* @__PURE__ */ jsx("span", { className: "font-mono text-xs", children: param.name }),
      param.required && /* @__PURE__ */ jsx("span", { className: "text-destructive", children: "*" }),
      /* @__PURE__ */ jsx("span", { className: "font-mono text-[11px] font-normal text-muted-foreground", children: describeSchemaType(schema ?? param.schema) }),
      param.deprecated && /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase text-amber-600", children: "obsoleto" })
    ] }),
    options ? /* @__PURE__ */ jsxs(Select, { value: value || void 0, onValueChange: onChange, children: [
      /* @__PURE__ */ jsx(SelectTrigger, { id: inputId, "aria-label": param.name, className: cn("h-9 font-mono text-xs", error && "border-destructive"), children: /* @__PURE__ */ jsx(SelectValue, { placeholder: "Selecione" }) }),
      /* @__PURE__ */ jsx(SelectContent, { children: options.map((option) => /* @__PURE__ */ jsx(SelectItem, { value: String(option), className: "font-mono text-xs", children: String(option) }, String(option))) })
    ] }) : /* @__PURE__ */ jsx(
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
    param.description && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: param.description }),
    error && /* @__PURE__ */ jsx("p", { className: "text-xs text-destructive", children: error })
  ] });
}
function ResponseView({ result }) {
  const [copied, setCopied] = useState(false);
  const [showHeaders, setShowHeaders] = useState(false);
  const pretty = useMemo(() => prettyBody(result.body, result.contentType), [result.body, result.contentType]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pretty);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("N\xE3o foi poss\xEDvel copiar");
    }
  };
  return /* @__PURE__ */ jsxs(
    motion.div,
    {
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: 8 },
      transition: { duration: 0.2 },
      className: "space-y-2 rounded-lg border bg-muted/30 p-3",
      "data-testid": "explorer-response",
      children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxs("span", { className: cn("rounded px-2 py-0.5 font-mono text-xs font-semibold", statusTone(result.status)), children: [
            result.status,
            " ",
            result.statusText
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "text-xs text-muted-foreground", children: [
            result.latencyMs,
            " ms"
          ] }),
          result.truncated && /* @__PURE__ */ jsx("span", { className: "text-xs text-amber-600", children: "Resposta truncada em 1 MB" }),
          /* @__PURE__ */ jsxs("div", { className: "ml-auto flex items-center gap-1", children: [
            /* @__PURE__ */ jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "h-7 px-2 text-xs", onClick: () => setShowHeaders((v) => !v), children: [
              "Cabe\xE7alhos",
              /* @__PURE__ */ jsx(motion.span, { className: "ml-1 flex", animate: { rotate: showHeaders ? 180 : 0 }, children: /* @__PURE__ */ jsx(ChevronDown, { className: "h-3 w-3" }) })
            ] }),
            /* @__PURE__ */ jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "h-7 px-2 text-xs", onClick: () => void copy(), "aria-label": "Copiar resposta", children: [
              copied ? /* @__PURE__ */ jsx(Check, { className: "mr-1 h-3 w-3" }) : /* @__PURE__ */ jsx(Copy, { className: "mr-1 h-3 w-3" }),
              copied ? "Copiado" : "Copiar"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "truncate font-mono text-[11px] text-muted-foreground", title: result.url, children: result.url }),
        /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: showHeaders && /* @__PURE__ */ jsx(
          motion.pre,
          {
            initial: { height: 0, opacity: 0 },
            animate: { height: "auto", opacity: 1 },
            exit: { height: 0, opacity: 0 },
            className: "overflow-hidden rounded bg-background p-2 font-mono text-[11px]",
            children: Object.entries(result.headers).map(([name, value]) => `${name}: ${value}`).join("\n") || "(nenhum)"
          }
        ) }),
        /* @__PURE__ */ jsx("pre", { className: "max-h-96 overflow-auto whitespace-pre-wrap break-all rounded bg-background p-3 font-mono text-xs", children: pretty || /* @__PURE__ */ jsx("span", { className: "text-muted-foreground", children: "(corpo vazio)" }) })
      ]
    }
  );
}
function OperationPanel({ operation, schemas, integrationName, onOpenSchema, execute, blockedReason }) {
  const initialValues = useMemo(() => {
    const values2 = {};
    for (const param of operation.parameters) values2[parameterKey(param)] = initialParameterValue(param, schemas);
    return values2;
  }, [operation.parameters, schemas]);
  const initialBody = useMemo(
    () => operation.requestBody ? initialBodyText(operation.requestBody.example, operation.requestBody.schema, schemas) : "",
    [operation.requestBody, schemas]
  );
  const [values, setValues] = useState(initialValues);
  const [body, setBody] = useState(initialBody);
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [failure, setFailure] = useState(null);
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
  return /* @__PURE__ */ jsxs("div", { className: "space-y-4 pt-1", "data-ctrl-enter-scope": true, children: [
    (operation.description || operation.summary) && /* @__PURE__ */ jsx("p", { className: "whitespace-pre-line text-sm text-muted-foreground", children: operation.description ?? operation.summary }),
    grouped.map((group) => /* @__PURE__ */ jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsx("h4", { className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: LOCATION_LABELS[group.location] }),
      /* @__PURE__ */ jsx("div", { className: FORM_GRID_COMPACT, children: group.params.map((param) => {
        const key = parameterKey(param);
        return /* @__PURE__ */ jsx(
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
    operation.requestBody && /* @__PURE__ */ jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsxs("h4", { className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: [
          "Corpo ",
          operation.requestBody.required && /* @__PURE__ */ jsx("span", { className: "text-destructive", children: "*" })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "font-mono text-[11px] text-muted-foreground", children: operation.requestBody.contentType }),
        /* @__PURE__ */ jsxs(
          Button,
          {
            type: "button",
            variant: "ghost",
            size: "sm",
            className: "ml-auto h-7 px-2 text-xs",
            onClick: () => setBody(initialBody),
            disabled: body === initialBody,
            children: [
              /* @__PURE__ */ jsx(RotateCcw, { className: "mr-1 h-3 w-3" }),
              " Restaurar exemplo"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsx(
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
      bodyError && /* @__PURE__ */ jsx("p", { className: "text-xs text-destructive", children: bodyError }),
      operation.requestBody.schema && /* @__PURE__ */ jsxs("details", { className: "rounded-md border p-2 text-sm", children: [
        /* @__PURE__ */ jsx("summary", { className: "cursor-pointer text-xs font-medium text-muted-foreground", children: "Schema do corpo" }),
        /* @__PURE__ */ jsx("div", { className: "mt-2", children: /* @__PURE__ */ jsx(SchemaTree, { node: operation.requestBody.schema, schemas, onOpenRef: onOpenSchema }) })
      ] })
    ] }),
    operation.responses.length > 0 && /* @__PURE__ */ jsxs("details", { className: "rounded-md border p-2 text-sm", children: [
      /* @__PURE__ */ jsx("summary", { className: "cursor-pointer text-xs font-medium text-muted-foreground", children: "Respostas documentadas" }),
      /* @__PURE__ */ jsx("ul", { className: "mt-2 space-y-2", children: operation.responses.map((response) => /* @__PURE__ */ jsxs("li", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-baseline gap-2", children: [
          /* @__PURE__ */ jsx("span", { className: "font-mono text-xs font-semibold", children: response.status }),
          /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: response.description })
        ] }),
        response.schema && /* @__PURE__ */ jsx(SchemaTree, { node: response.schema, schemas, onOpenRef: onOpenSchema, defaultDepth: 0 })
      ] }, response.status)) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-2", children: [
      blockedReason && /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: blockedReason }),
      /* @__PURE__ */ jsxs(Button, { type: "button", "data-ctrl-enter-submit": true, onClick: requestRun, disabled: running || Boolean(blockedReason), children: [
        running ? /* @__PURE__ */ jsx(Loader2, { className: "mr-2 h-4 w-4 animate-spin" }) : /* @__PURE__ */ jsx(Play, { className: "mr-2 h-4 w-4" }),
        "Executar"
      ] })
    ] }),
    /* @__PURE__ */ jsxs(AnimatePresence, { mode: "wait", children: [
      failure && /* @__PURE__ */ jsx(
        motion.p,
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
      result && /* @__PURE__ */ jsx(ResponseView, { result }, `${result.status}-${result.latencyMs}`)
    ] }),
    /* @__PURE__ */ jsx(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: /* @__PURE__ */ jsxs(AlertDialogContent, { children: [
      /* @__PURE__ */ jsxs(AlertDialogHeader, { children: [
        /* @__PURE__ */ jsxs(AlertDialogTitle, { children: [
          "Executar ",
          operation.method.toUpperCase(),
          "?"
        ] }),
        /* @__PURE__ */ jsxs(AlertDialogDescription, { children: [
          "Esta opera\xE7\xE3o pode alterar dados em ",
          integrationName,
          ". A chamada usa as credenciais configuradas na integra\xE7\xE3o e fica registrada na auditoria."
        ] })
      ] }),
      /* @__PURE__ */ jsxs(AlertDialogFooter, { children: [
        /* @__PURE__ */ jsx(AlertDialogCancel, { children: "Cancelar" }),
        /* @__PURE__ */ jsx(AlertDialogAction, { onClick: () => void run(), children: "Executar" })
      ] })
    ] }) })
  ] });
}

export {
  prettyBody,
  OperationPanel
};
