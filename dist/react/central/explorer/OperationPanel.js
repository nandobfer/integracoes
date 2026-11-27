"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FORM_GRID_COMPACT } from "../../ui/form-grid.js";
import { Check, ChevronDown, Copy, Loader2, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "../../ui/alert-dialog.js";
import { Button } from "../../ui/button.js";
import { Input } from "../../ui/input.js";
import { Label } from "../../ui/label.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select.js";
import { Textarea } from "../../ui/textarea.js";
import { cn } from "../../lib/utils.js";
import { describeSchemaType, initialBodyText, initialParameterValue, jsonError, parameterKey, resolveSchema, splitParameterValues, validateParameters, } from "../../../core/openapi/examples.js";
import { isMutatingMethod, } from "../../../core/openapi/types.js";
import { integrationErrorMessage } from "../../hooks/useIntegrations.js";
import { statusTone } from "./MethodBadge.js";
import { SchemaTree } from "./SchemaTree.js";
const LOCATION_LABELS = {
    path: "Caminho",
    query: "Query",
    header: "Cabeçalhos",
};
function isJsonContent(contentType) {
    return Boolean(contentType && /json/i.test(contentType));
}
export function prettyBody(body, contentType) {
    if (!isJsonContent(contentType) && !/^\s*[[{]/.test(body))
        return body;
    try {
        return JSON.stringify(JSON.parse(body), null, 2);
    }
    catch {
        return body;
    }
}
function ParameterInput({ param, value, error, schemas, onChange, }) {
    const schema = resolveSchema(param.schema, schemas);
    const inputId = `param-${param.in}-${param.name}`;
    const type = schema?.type?.split(" | ")[0];
    const options = schema?.enum ?? (type === "boolean" ? [true, false] : undefined);
    return (_jsxs("div", { className: "space-y-1", children: [_jsxs(Label, { htmlFor: inputId, className: "flex flex-wrap items-baseline gap-x-2", children: [_jsx("span", { className: "font-mono text-xs", children: param.name }), param.required && _jsx("span", { className: "text-destructive", children: "*" }), _jsx("span", { className: "font-mono text-[11px] font-normal text-muted-foreground", children: describeSchemaType(schema ?? param.schema) }), param.deprecated && _jsx("span", { className: "text-[10px] uppercase text-amber-600", children: "obsoleto" })] }), options ? (_jsxs(Select, { value: value || undefined, onValueChange: onChange, children: [_jsx(SelectTrigger, { id: inputId, "aria-label": param.name, className: cn("h-9 font-mono text-xs", error && "border-destructive"), children: _jsx(SelectValue, { placeholder: "Selecione" }) }), _jsx(SelectContent, { children: options.map((option) => (_jsx(SelectItem, { value: String(option), className: "font-mono text-xs", children: String(option) }, String(option)))) })] })) : (_jsx(Input, { id: inputId, value: value, onChange: (event) => onChange(event.target.value), inputMode: type === "integer" || type === "number" ? "decimal" : undefined, placeholder: schema?.format ?? type ?? "", "aria-invalid": Boolean(error), className: cn("h-9 font-mono text-xs", error && "border-destructive") })), param.description && _jsx("p", { className: "text-xs text-muted-foreground", children: param.description }), error && _jsx("p", { className: "text-xs text-destructive", children: error })] }));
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
        }
        catch {
            toast.error("Não foi possível copiar");
        }
    };
    return (_jsxs(motion.div, { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 8 }, transition: { duration: 0.2 }, className: "space-y-2 rounded-lg border bg-muted/30 p-3", "data-testid": "explorer-response", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsxs("span", { className: cn("rounded px-2 py-0.5 font-mono text-xs font-semibold", statusTone(result.status)), children: [result.status, " ", result.statusText] }), _jsxs("span", { className: "text-xs text-muted-foreground", children: [result.latencyMs, " ms"] }), result.truncated && _jsx("span", { className: "text-xs text-amber-600", children: "Resposta truncada em 1 MB" }), _jsxs("div", { className: "ml-auto flex items-center gap-1", children: [_jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "h-7 px-2 text-xs", onClick: () => setShowHeaders((v) => !v), children: ["Cabe\u00E7alhos", _jsx(motion.span, { className: "ml-1 flex", animate: { rotate: showHeaders ? 180 : 0 }, children: _jsx(ChevronDown, { className: "h-3 w-3" }) })] }), _jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "h-7 px-2 text-xs", onClick: () => void copy(), "aria-label": "Copiar resposta", children: [copied ? _jsx(Check, { className: "mr-1 h-3 w-3" }) : _jsx(Copy, { className: "mr-1 h-3 w-3" }), copied ? "Copiado" : "Copiar"] })] })] }), _jsx("p", { className: "truncate font-mono text-[11px] text-muted-foreground", title: result.url, children: result.url }), _jsx(AnimatePresence, { initial: false, children: showHeaders && (_jsx(motion.pre, { initial: { height: 0, opacity: 0 }, animate: { height: "auto", opacity: 1 }, exit: { height: 0, opacity: 0 }, className: "overflow-hidden rounded bg-background p-2 font-mono text-[11px]", children: Object.entries(result.headers)
                        .map(([name, value]) => `${name}: ${value}`)
                        .join("\n") || "(nenhum)" })) }), _jsx("pre", { className: "max-h-96 overflow-auto whitespace-pre-wrap break-all rounded bg-background p-3 font-mono text-xs", children: pretty || _jsx("span", { className: "text-muted-foreground", children: "(corpo vazio)" }) })] }));
}
/**
 * Detalhe de uma operação: descrição, formulário de parâmetros gerado pelo schema, editor do
 * corpo (JSON com exemplo) e execução — com confirmação para métodos que alteram dados.
 */
export function OperationPanel({ operation, schemas, integrationName, onOpenSchema, execute, blockedReason }) {
    const initialValues = useMemo(() => {
        const values = {};
        for (const param of operation.parameters)
            values[parameterKey(param)] = initialParameterValue(param, schemas);
        return values;
    }, [operation.parameters, schemas]);
    const initialBody = useMemo(() => (operation.requestBody ? initialBodyText(operation.requestBody.example, operation.requestBody.schema, schemas) : ""), [operation.requestBody, schemas]);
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
    const grouped = ["path", "query", "header"]
        .map((location) => ({ location, params: operation.parameters.filter((p) => p.in === location) }))
        .filter((group) => group.params.length > 0);
    const run = async () => {
        setConfirming(false);
        setRunning(true);
        setFailure(null);
        try {
            const split = splitParameterValues(operation.parameters, values);
            const response = await execute({
                operation: operation.key,
                ...split,
                body: operation.requestBody && body.trim() !== "" ? body : undefined,
            });
            setResult(response);
        }
        catch (error) {
            setResult(null);
            setFailure(integrationErrorMessage(error, "Não foi possível executar a operação"));
        }
        finally {
            setRunning(false);
        }
    };
    const requestRun = () => {
        const nextErrors = validateParameters(operation.parameters, values, schemas);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0 || bodyError)
            return;
        if (operation.requestBody?.required && body.trim() === "") {
            setFailure("O corpo da requisição é obrigatório");
            return;
        }
        if (mutating)
            setConfirming(true);
        else
            void run();
    };
    return (_jsxs("div", { className: "space-y-4 pt-1", "data-ctrl-enter-scope": true, children: [(operation.description || operation.summary) && (_jsx("p", { className: "whitespace-pre-line text-sm text-muted-foreground", children: operation.description ?? operation.summary })), grouped.map((group) => (_jsxs("section", { className: "space-y-2", children: [_jsx("h4", { className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: LOCATION_LABELS[group.location] }), _jsx("div", { className: FORM_GRID_COMPACT, children: group.params.map((param) => {
                            const key = parameterKey(param);
                            return (_jsx(ParameterInput, { param: param, value: values[key] ?? "", error: errors[key], schemas: schemas, onChange: (value) => {
                                    setValues((prev) => ({ ...prev, [key]: value }));
                                    if (errors[key])
                                        setErrors((prev) => ({ ...prev, [key]: "" }));
                                } }, key));
                        }) })] }, group.location))), operation.requestBody && (_jsxs("section", { className: "space-y-2", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsxs("h4", { className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: ["Corpo ", operation.requestBody.required && _jsx("span", { className: "text-destructive", children: "*" })] }), _jsx("span", { className: "font-mono text-[11px] text-muted-foreground", children: operation.requestBody.contentType }), _jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "ml-auto h-7 px-2 text-xs", onClick: () => setBody(initialBody), disabled: body === initialBody, children: [_jsx(RotateCcw, { className: "mr-1 h-3 w-3" }), " Restaurar exemplo"] })] }), _jsx(Textarea, { value: body, onChange: (event) => setBody(event.target.value), spellCheck: false, "aria-label": "Corpo da requisi\u00E7\u00E3o", "aria-invalid": Boolean(bodyError), className: cn("min-h-40 font-mono text-xs", bodyError && "border-destructive") }), bodyError && _jsx("p", { className: "text-xs text-destructive", children: bodyError }), operation.requestBody.schema && (_jsxs("details", { className: "rounded-md border p-2 text-sm", children: [_jsx("summary", { className: "cursor-pointer text-xs font-medium text-muted-foreground", children: "Schema do corpo" }), _jsx("div", { className: "mt-2", children: _jsx(SchemaTree, { node: operation.requestBody.schema, schemas: schemas, onOpenRef: onOpenSchema }) })] }))] })), operation.responses.length > 0 && (_jsxs("details", { className: "rounded-md border p-2 text-sm", children: [_jsx("summary", { className: "cursor-pointer text-xs font-medium text-muted-foreground", children: "Respostas documentadas" }), _jsx("ul", { className: "mt-2 space-y-2", children: operation.responses.map((response) => (_jsxs("li", { className: "space-y-1", children: [_jsxs("div", { className: "flex items-baseline gap-2", children: [_jsx("span", { className: "font-mono text-xs font-semibold", children: response.status }), _jsx("span", { className: "text-xs text-muted-foreground", children: response.description })] }), response.schema && _jsx(SchemaTree, { node: response.schema, schemas: schemas, onOpenRef: onOpenSchema, defaultDepth: 0 })] }, response.status))) })] })), _jsxs("div", { className: "flex items-center justify-end gap-2", children: [blockedReason && _jsx("span", { className: "text-xs text-muted-foreground", children: blockedReason }), _jsxs(Button, { type: "button", "data-ctrl-enter-submit": true, onClick: requestRun, disabled: running || Boolean(blockedReason), children: [running ? _jsx(Loader2, { className: "mr-2 h-4 w-4 animate-spin" }) : _jsx(Play, { className: "mr-2 h-4 w-4" }), "Executar"] })] }), _jsxs(AnimatePresence, { mode: "wait", children: [failure && (_jsx(motion.p, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, className: "rounded-md border border-destructive/40 bg-destructive/5 p-2 text-sm text-destructive", role: "alert", children: failure }, "failure")), result && _jsx(ResponseView, { result: result }, `${result.status}-${result.latencyMs}`)] }), _jsx(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsxs(AlertDialogTitle, { children: ["Executar ", operation.method.toUpperCase(), "?"] }), _jsxs(AlertDialogDescription, { children: ["Esta opera\u00E7\u00E3o pode alterar dados em ", integrationName, ". A chamada usa as credenciais configuradas na integra\u00E7\u00E3o e fica registrada na auditoria."] })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { onClick: () => void run(), children: "Executar" })] })] }) })] }));
}
