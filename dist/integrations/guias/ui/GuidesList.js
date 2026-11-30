"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, FileText, Plus, TriangleAlert } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EmptyState } from "../../../react/feedback/EmptyState.js";
import { ErrorState } from "../../../react/feedback/ErrorState.js";
import { apiErrorMessage } from "../../../react/runtime.js";
import { Badge } from "../../../react/ui/badge.js";
import { Button } from "../../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeaderWithActions, CardTitle } from "../../../react/ui/card.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../react/ui/dialog.js";
import { Input } from "../../../react/ui/input.js";
import { Label } from "../../../react/ui/label.js";
import { OptionTabs } from "../../../react/ui/option-tabs.js";
import { SearchPicker } from "../../../react/ui/search-picker.js";
import { Skeleton } from "../../../react/ui/skeleton.js";
import { GUIDE_LIMITS, guideRouteOptionLabel } from "../index.js";
import { useCreateGuide, useGuideRoutes, useGuidesList } from "./hooks.js";
import { formatGuideDateTime, Notice, useGuiasOptions } from "./options.js";
const FILTERS = [
    { value: "todos", label: "Todos" },
    { value: "ativos", label: "Ativos" },
    { value: "inativos", label: "Inativos" },
    { value: "arquivados", label: "Arquivados" },
];
/** Novo guia: a tela vem do seletor com busca (catálogo do app); uma tela só tem um guia. */
export function NewGuideDialog({ open, onOpenChange, onCreated }) {
    const { schemas } = useGuiasOptions();
    const routes = useGuideRoutes(open);
    const create = useCreateGuide();
    const form = useForm({ resolver: zodResolver(schemas.guideCreateSchema), mode: "onChange", defaultValues: { rota: "", titulo: "" } });
    const errors = form.formState.errors;
    const submit = form.handleSubmit(async (values) => {
        const created = await create.mutateAsync(values).catch(() => null);
        if (!created)
            return;
        form.reset();
        onOpenChange(false);
        onCreated(created.id);
    });
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Novo guia" }), _jsx(DialogDescription, { children: "Escolha a tela. O guia nasce inativo, com um rascunho para voc\u00EA editar e publicar." })] }), _jsxs("div", { className: "flex flex-col gap-4", children: [_jsx(Controller, { control: form.control, name: "rota", render: ({ field }) => {
                                const chosen = routes.data?.find((item) => item.padrao === field.value);
                                return (_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "guide-new-route", children: "Tela" }), _jsx(SearchPicker, { trigger: _jsx(Button, { id: "guide-new-route", type: "button", variant: "outline", className: "w-full justify-between font-normal", "aria-invalid": Boolean(errors.rota) || undefined, children: _jsx("span", { className: "truncate", children: chosen ? guideRouteOptionLabel(chosen) : "Digite para buscar a tela" }) }), items: routes.data ?? [], getKey: (route) => route.padrao, searchKeys: ["titulo", "padrao"], renderItem: (route) => (_jsxs("span", { className: "flex min-w-0 flex-col", children: [_jsx("span", { className: "truncate", children: guideRouteOptionLabel(route) }), _jsx("span", { className: "truncate text-xs text-muted-foreground", children: route.guiaId ? "Já tem guia" : route.padrao })] })), disabledReason: (route) => (route.guiaId ? "Já tem guia" : false), onPick: (route) => {
                                                field.onChange(route.padrao);
                                                if (!form.getValues("titulo"))
                                                    form.setValue("titulo", route.titulo, { shouldValidate: true });
                                            }, loading: routes.isLoading, searchLabel: "Buscar a tela", listLabel: "Telas", emptyText: "Nenhuma tela dispon\u00EDvel", emptySearchText: "Nenhuma tela encontrada" }), errors.rota?.message && _jsx("p", { className: "text-xs text-destructive", children: errors.rota.message })] }));
                            } }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "guide-new-title", children: "T\u00EDtulo do guia" }), _jsx(Input, { id: "guide-new-title", maxLength: GUIDE_LIMITS.tituloGuia, "aria-invalid": Boolean(errors.titulo) || undefined, ...form.register("titulo") }), errors.titulo?.message && _jsx("p", { className: "text-xs text-destructive", children: errors.titulo.message })] })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), children: "Cancelar" }), _jsx(Button, { type: "button", disabled: create.isPending, onClick: () => void submit(), children: create.isPending ? "Criando…" : "Criar guia" })] })] }) }));
}
/** Lista dos guias: tela, título, ativo, versão vigente, publicação e o aviso de elemento não encontrado. */
export function GuidesList({ situacao, onSituacao, canEdit, onOpen }) {
    const { texts } = useGuiasOptions();
    const query = useGuidesList(situacao);
    const [creating, setCreating] = useState(false);
    const guides = query.data?.guias ?? [];
    const newButton = (_jsxs(Button, { type: "button", size: "sm", onClick: () => setCreating(true), children: [_jsx(Plus, { "aria-hidden": true }), "Novo guia"] }));
    return (_jsxs(Card, { children: [_jsxs(CardHeaderWithActions, { actions: canEdit ? newButton : undefined, children: [_jsx(CardTitle, { children: texts?.title ?? "Guias de primeiros passos" }), _jsx(CardDescription, { children: texts?.description ?? "Cada tela pode ter um guia, mostrado na primeira visita de cada pessoa, com os elementos realçados." })] }), _jsx(CardContent, { children: _jsxs("div", { className: "flex flex-col gap-3", children: [query.data?.aviso && _jsx(Notice, { title: "Guias de f\u00E1brica", children: query.data.aviso }), _jsx(OptionTabs, { options: FILTERS, value: situacao, onChange: onSituacao, "aria-label": "Situa\u00E7\u00E3o dos guias", size: "sm" }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsxs(motion.div, { className: "space-y-2", children: [_jsx(Skeleton, { className: "h-12 w-full" }), _jsx(Skeleton, { className: "h-12 w-full" })] }, "loading")) : query.isError ? (_jsx(motion.div, { children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar os guias", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : guides.length === 0 ? (_jsx(motion.div, { children: _jsx(EmptyState, { icon: FileText, title: "Nenhum guia aqui", description: canEdit ? "Crie um guia escolhendo a tela." : "Nenhum guia nesta situação.", children: canEdit && newButton }) }, "empty")) : (_jsx(motion.ul, { className: "divide-y rounded-md border", "aria-label": "Guias", initial: { opacity: 0 }, animate: { opacity: 1 }, children: guides.map((guide) => (_jsx(motion.li, { layout: "position", initial: { opacity: 0 }, animate: { opacity: 1 }, children: _jsxs("button", { type: "button", onClick: () => onOpen(guide.id), className: "flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring", children: [_jsxs("span", { className: "flex min-w-0 flex-1 flex-col", children: [_jsxs("span", { className: "flex flex-wrap items-center gap-2 font-medium", children: [guide.titulo, guide.arquivado ? _jsx(Badge, { variant: "outline", children: "Arquivado" }) : guide.ativo ? _jsx(Badge, { variant: "success", children: "Ativo" }) : _jsx(Badge, { variant: "outline", children: "Inativo" }), guide.alvosAusentes > 0 && (_jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx(TriangleAlert, { className: "h-3 w-3 text-yellow-600", "aria-hidden": true }), _jsx(Badge, { variant: "warning", children: "Elemento n\u00E3o encontrado" })] }))] }), _jsxs("span", { className: "truncate text-sm text-muted-foreground", children: [guide.rota, " \u00B7 ", guide.rotaTitulo, guide.versaoAtiva ? ` · versão ${guide.versaoAtiva}` : " · sem versão publicada", guide.publicadoEm ? ` · ${formatGuideDateTime(guide.publicadoEm)}` : "", guide.publicadoPorNome ? ` por ${guide.publicadoPorNome}` : ""] })] }), _jsx(ChevronRight, { className: "h-4 w-4 shrink-0 text-muted-foreground", "aria-hidden": true })] }) }, guide.id))) }, `lista-${situacao}`)) })] }) }), _jsx(NewGuideDialog, { open: creating, onOpenChange: setCreating, onCreated: onOpen })] }));
}
