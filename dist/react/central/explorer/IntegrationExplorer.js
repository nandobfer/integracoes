"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ChevronRight, KeyRound, Lock, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../../ui/button.js";
import { Card, CardContent, CardHeader } from "../../ui/card.js";
import { Input } from "../../ui/input.js";
import { Skeleton } from "../../ui/skeleton.js";
import { cn } from "../../lib/utils.js";
import { integrationErrorMessage } from "../../hooks/useIntegrations.js";
import { useExecuteOperation, useExplorerSpec } from "../../hooks/useIntegrationExplorer.js";
import { IconAction } from "../IconAction.js";
import { ClientTokenField } from "./ClientTokenField.js";
import { MethodBadge } from "./MethodBadge.js";
import { OperationPanel } from "./OperationPanel.js";
import { SchemaTree } from "./SchemaTree.js";
/** Filtra operações por caminho, resumo, operationId ou método. */
export function filterOperations(operations, search) {
    const term = search.trim().toLowerCase();
    if (!term)
        return operations;
    return operations.filter((op) => [op.path, op.summary, op.operationId, op.method, op.description].some((value) => value?.toLowerCase().includes(term)));
}
const listMotion = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.03 } },
};
const itemMotion = {
    hidden: { opacity: 0, y: 6 },
    visible: { opacity: 1, y: 0 },
};
function TagGroup({ name, description, operations, openOperation, onToggleOperation, renderPanel, defaultOpen, }) {
    const [open, setOpen] = useState(defaultOpen);
    return (_jsxs(motion.section, { variants: itemMotion, className: "overflow-hidden rounded-lg border", children: [_jsxs("button", { type: "button", onClick: () => setOpen((v) => !v), className: "flex w-full items-center gap-2 bg-muted/40 px-3 py-2 text-left transition-colors hover:bg-muted/70", "aria-expanded": open, children: [_jsx(motion.span, { className: "flex", animate: { rotate: open ? 90 : 0 }, transition: { duration: 0.15 }, children: _jsx(ChevronRight, { className: "h-4 w-4 text-muted-foreground" }) }), _jsx("span", { className: "font-semibold", children: name }), _jsx("span", { className: "rounded-full bg-background px-2 text-xs text-muted-foreground", children: operations.length }), description && _jsx("span", { className: "min-w-0 truncate text-xs text-muted-foreground", children: description })] }), _jsx(AnimatePresence, { initial: false, children: open && (_jsx(motion.ul, { initial: { height: 0, opacity: 0 }, animate: { height: "auto", opacity: 1 }, exit: { height: 0, opacity: 0 }, transition: { duration: 0.2, ease: "easeOut" }, className: "divide-y overflow-hidden", children: operations.map((operation) => {
                        const expanded = openOperation === operation.key;
                        return (_jsxs("li", { children: [_jsxs("button", { type: "button", onClick: () => onToggleOperation(operation.key), className: cn("flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/40", expanded && "bg-muted/30"), "aria-expanded": expanded, "data-testid": `operation-${operation.key}`, children: [_jsx(MethodBadge, { method: operation.method }), _jsx("span", { className: cn("min-w-0 truncate font-mono text-xs", operation.deprecated && "line-through opacity-60"), children: operation.path }), _jsx("span", { className: "hidden min-w-0 flex-1 truncate text-xs text-muted-foreground sm:block", children: operation.summary }), operation.deprecated && _jsx("span", { className: "text-[10px] uppercase text-amber-600", children: "obsoleta" }), operation.secured && _jsx(Lock, { className: "h-3.5 w-3.5 shrink-0 text-muted-foreground", "aria-label": "Exige autentica\u00E7\u00E3o" })] }), _jsx(AnimatePresence, { initial: false, children: expanded && (_jsx(motion.div, { initial: { height: 0, opacity: 0 }, animate: { height: "auto", opacity: 1 }, exit: { height: 0, opacity: 0 }, transition: { duration: 0.22, ease: "easeOut" }, className: "overflow-hidden", children: _jsx("div", { className: "border-t bg-background px-4 py-3", children: renderPanel(operation) }) })) })] }, operation.key));
                    }) })) })] }));
}
function SchemasView({ schemas, selected, onSelect, search, }) {
    const names = Object.keys(schemas)
        .filter((name) => name.toLowerCase().includes(search.trim().toLowerCase()))
        .sort((a, b) => a.localeCompare(b));
    if (names.length === 0)
        return _jsx("p", { className: "py-8 text-center text-sm text-muted-foreground", children: "Nenhum schema encontrado." });
    return (_jsx(motion.ul, { initial: "hidden", animate: "visible", variants: listMotion, className: "space-y-2", children: names.map((name) => {
            const open = selected === name;
            return (_jsxs(motion.li, { variants: itemMotion, className: "overflow-hidden rounded-lg border", id: `schema-${name}`, children: [_jsxs("button", { type: "button", onClick: () => onSelect(open ? null : name), className: "flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/40", "aria-expanded": open, children: [_jsx(motion.span, { className: "flex", animate: { rotate: open ? 90 : 0 }, transition: { duration: 0.15 }, children: _jsx(ChevronRight, { className: "h-4 w-4 text-muted-foreground" }) }), _jsx("span", { className: "font-mono text-sm font-medium", children: name }), schemas[name].description && (_jsx("span", { className: "min-w-0 truncate text-xs text-muted-foreground", children: schemas[name].description }))] }), _jsx(AnimatePresence, { initial: false, children: open && (_jsx(motion.div, { initial: { height: 0, opacity: 0 }, animate: { height: "auto", opacity: 1 }, exit: { height: 0, opacity: 0 }, transition: { duration: 0.2 }, className: "overflow-hidden border-t px-3 py-2", children: _jsx(SchemaTree, { node: { ref: name }, schemas: schemas, onOpenRef: onSelect }) })) })] }, name));
        }) }));
}
function ExplorerSkeleton() {
    return (_jsxs("div", { className: "space-y-3", role: "status", "aria-label": "Carregando documenta\u00E7\u00E3o", children: [_jsx(Skeleton, { className: "h-6 w-1/3" }), _jsx(Skeleton, { className: "h-9 w-full" }), [0, 1, 2].map((i) => (_jsx(Skeleton, { className: "h-12 w-full" }, i)))] }));
}
/**
 * Explorador da documentação Swagger (OpenAPI 3.x) da integração: operações agrupadas por tag,
 * schemas e execução com as credenciais do servidor. Substitui o formulário na coluna da
 * esquerda; o debug continua à direita e recebe as linhas `[explorar]`.
 */
export function IntegrationExplorer({ id, integrationName, swaggerUrl, onBack }) {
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
    const visibleKeys = useMemo(() => new Set(filterOperations(data?.spec.operations ?? [], search).map((op) => op.key)), [data, search]);
    const reload = async () => {
        setReloading(true);
        try {
            await spec.reload();
            toast.success("Especificação recarregada");
        }
        catch (error) {
            toast.error(integrationErrorMessage(error, "Não foi possível recarregar a especificação"));
        }
        finally {
            setReloading(false);
        }
    };
    const openSchema = (name) => {
        setTab("schemas");
        setSelectedSchema(name);
        setSearch("");
    };
    const blockedReason = data && !data.baseUrl ? "Sem URL base para executar" : undefined;
    return (_jsxs(Card, { children: [_jsxs(CardHeader, { className: "space-y-3", children: [_jsxs("div", { className: "flex items-start gap-2", children: [_jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "-ml-2 h-8", onClick: onBack, children: [_jsx(ArrowLeft, { className: "mr-1.5 h-4 w-4" }), " Voltar ao formul\u00E1rio"] }), _jsx("div", { className: "ml-auto", children: _jsx(IconAction, { label: "Recarregar especifica\u00E7\u00E3o", icon: _jsx(RefreshCw, { className: cn("h-4 w-4", reloading && "animate-spin") }), onClick: () => void reload(), disabled: reloading || spec.isLoading }) })] }), data && (_jsxs(motion.div, { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, className: "space-y-1", children: [_jsxs("h2", { className: "flex flex-wrap items-baseline gap-2 text-lg font-semibold", children: [data.spec.info.title, data.spec.info.version && _jsxs("span", { className: "rounded bg-muted px-1.5 font-mono text-xs text-muted-foreground", children: ["v", data.spec.info.version] }), _jsxs("span", { className: "font-mono text-xs font-normal text-muted-foreground", children: ["OpenAPI ", data.spec.openapi] })] }), _jsxs("p", { className: "truncate font-mono text-[11px] text-muted-foreground", title: data.baseUrl ?? undefined, children: ["Base: ", data.baseUrl ?? "—"] }), _jsx("p", { className: "flex items-center gap-1.5 text-xs text-muted-foreground", children: data.auth ? (data.clientAuthorization ? (_jsxs(_Fragment, { children: [_jsx(KeyRound, { className: "h-3.5 w-3.5 text-primary" }), " ", data.auth] })) : data.authReady ? (_jsxs(_Fragment, { children: [_jsx(KeyRound, { className: "h-3.5 w-3.5 text-emerald-600" }), " Autentica\u00E7\u00E3o autom\u00E1tica: ", data.auth] })) : (_jsxs(_Fragment, { children: [_jsx(ShieldAlert, { className: "h-3.5 w-3.5 text-amber-600" }), " Credenciais incompletas na integra\u00E7\u00E3o (", data.auth, ")"] }))) : (_jsxs(_Fragment, { children: [_jsx(ShieldAlert, { className: "h-3.5 w-3.5" }), " Sem autentica\u00E7\u00E3o autom\u00E1tica para esta integra\u00E7\u00E3o"] })) })] })), data?.clientAuthorization && _jsx(ClientTokenField, { value: clientToken, onChange: setClientToken }), data && (_jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center", children: [_jsxs("div", { className: "relative flex-1", children: [_jsx(Search, { className: "absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" }), _jsx(Input, { value: search, onChange: (event) => setSearch(event.target.value), placeholder: tab === "operations" ? "Buscar operação" : "Buscar schema", "aria-label": tab === "operations" ? "Buscar operação" : "Buscar schema", className: "h-9 pl-8" })] }), _jsx("div", { className: "relative inline-flex rounded-md bg-muted p-1", role: "tablist", children: [
                                    ["operations", `Operações (${data.spec.operations.length})`],
                                    ["schemas", `Schemas (${Object.keys(data.spec.schemas).length})`],
                                ].map(([value, label]) => (_jsxs("button", { type: "button", role: "tab", "aria-selected": tab === value, onClick: () => {
                                        setTab(value);
                                        setSearch("");
                                    }, className: cn("relative z-10 rounded-sm px-3 py-1 text-sm font-medium transition-colors", tab === value ? "text-foreground" : "text-muted-foreground hover:text-foreground"), children: [tab === value && (_jsx(motion.span, { initial: { opacity: 0, scale: 0.92 }, animate: { opacity: 1, scale: 1 }, className: "absolute inset-0 -z-10 rounded-sm bg-background shadow-sm", transition: { type: "spring", stiffness: 400, damping: 30 } })), label] }, value))) })] }))] }), _jsxs(CardContent, { children: [spec.isLoading && _jsx(ExplorerSkeleton, {}), spec.isError && (_jsxs(motion.div, { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, className: "flex flex-col items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-6 text-center", role: "alert", children: [_jsx(ShieldAlert, { className: "h-6 w-6 text-destructive" }), _jsx("p", { className: "text-sm text-destructive", children: integrationErrorMessage(spec.error, "Não foi possível carregar a documentação") }), _jsx("p", { className: "break-all font-mono text-[11px] text-muted-foreground", children: swaggerUrl }), _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => void spec.refetch(), children: "Tentar novamente" })] })), data && (_jsx(AnimatePresence, { mode: "wait", children: _jsx(motion.div, { initial: { opacity: 0, x: tab === "operations" ? -12 : 12 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: tab === "operations" ? -12 : 12 }, transition: { duration: 0.18 }, children: tab === "operations" ? (data.spec.tags.every((group) => group.operations.every((key) => !visibleKeys.has(key))) ? (_jsx("p", { className: "py-8 text-center text-sm text-muted-foreground", children: data.spec.operations.length === 0 ? "A especificação não declara operações." : "Nenhuma operação encontrada." })) : (_jsx(motion.div, { initial: "hidden", animate: "visible", variants: listMotion, className: "space-y-3", children: data.spec.tags.map((group) => {
                                    const operations = group.operations
                                        .filter((key) => visibleKeys.has(key))
                                        .map((key) => operationsByKey.get(key))
                                        .filter((op) => Boolean(op));
                                    if (operations.length === 0)
                                        return null;
                                    return (_jsx(TagGroup
                                    // Busca ativa reabre os grupos com resultado.
                                    , { name: group.name, description: group.description, operations: operations, openOperation: openOperation, onToggleOperation: (key) => setOpenOperation((current) => (current === key ? null : key)), defaultOpen: Boolean(search) || data.spec.tags.length <= 3, renderPanel: (operation) => (_jsx(OperationPanel, { operation: operation, schemas: data.spec.schemas, integrationName: integrationName, onOpenSchema: openSchema, execute: (input) => execute.mutateAsync(data?.clientAuthorization && clientToken.trim()
                                                ? { ...input, headers: { ...input.headers, Authorization: `Bearer ${clientToken.trim()}` } }
                                                : input), blockedReason: blockedReason })) }, `${group.name}-${search ? "s" : ""}`));
                                }) }))) : (_jsx(SchemasView, { schemas: data.spec.schemas, selected: selectedSchema, onSelect: setSelectedSchema, search: search })) }, tab) }))] })] }));
}
