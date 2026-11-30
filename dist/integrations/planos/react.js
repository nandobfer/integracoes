"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { integrationDebugChannel } from "../../core/definition.js";
import { defineIntegrationClient } from "../../react/adapter.js";
import { cardMotion } from "../../react/central/detail/draft.js";
import { useSectionDraft } from "../../react/central/detail/section-draft.js";
import { EmptyState } from "../../react/feedback/EmptyState.js";
import { ErrorState } from "../../react/feedback/ErrorState.js";
import { useTargetProps } from "../../react/provider.js";
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog.js";
import { Badge } from "../../react/ui/badge.js";
import { Button } from "../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card.js";
import { IconAction } from "../../react/ui/icon-action.js";
import { Skeleton } from "../../react/ui/skeleton.js";
import { SortableList } from "../../react/ui/sortable-list.js";
import { Switch } from "../../react/ui/switch.js";
import { PLANOS_INTEGRATION_ID, PLAN_DEFAULT_LOCKED_MESSAGE, PLANS_UPDATED_EVENT, reorderPlans, upsertPlan } from "./index.js";
export const plansKeys = { all: ["plans"], settings: () => ["plans", "settings"] };
const BASE = "/integrations/planos/settings";
export function usePlansSettings(enabled = true) {
    return useQuery({ queryKey: plansKeys.settings(), enabled, queryFn: async () => unwrapApi((await integrationsApi().get(BASE)).data) });
}
export function useSavePlans() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input) => unwrapApi((await integrationsApi().put(BASE, input)).data),
        onSuccess: (data) => {
            toast.success("Planos salvos");
            queryClient.setQueryData(plansKeys.settings(), data);
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, "Não foi possível salvar os planos"));
            void queryClient.invalidateQueries({ queryKey: plansKeys.all });
        },
    });
}
/** Planos salvos por outra pessoa: o card recarrega a lista. */
export function usePlansRealtime(enabled = true) {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!enabled || !isRealtimeAvailable())
            return;
        const name = integrationDebugChannel(PLANOS_INTEGRATION_ID);
        const channel = acquireChannel(name);
        const refresh = () => void queryClient.invalidateQueries({ queryKey: plansKeys.all });
        channel.bind(PLANS_UPDATED_EVENT, refresh);
        return () => {
            channel.unbind(PLANS_UPDATED_EVENT, refresh);
            releaseChannel(name);
        };
    }, [enabled, queryClient]);
}
const extrasOf = (settings) => {
    const { planos: _planos, version: _version, ...extras } = settings;
    void _planos;
    void _version;
    return extras;
};
/** Linha de um plano: nome, resumo, selos e, com edição, ativo/inativo, editar e excluir. O padrão não sai nem desativa. */
export function PlanRow({ plan, summary, drag, canEdit, canRemove, onToggle, onEdit, onRemove }) {
    const locked = plan.padrao;
    return (_jsxs("div", { className: "flex items-center gap-3 rounded-md border bg-card p-3 max-sm:flex-wrap", "data-testid": "plan-row", children: [drag?.handle, _jsxs("div", { className: "flex min-w-0 flex-1 flex-col gap-0.5", children: [_jsxs("span", { className: "flex flex-wrap items-center gap-2 font-medium", children: [_jsx("span", { className: "break-words sm:truncate", children: plan.nome }), plan.padrao && _jsx(Badge, { variant: "info", children: "Plano padr\u00E3o" }), plan.destaque && _jsx(Badge, { variant: "secondary", children: "Mais escolhido" }), !plan.ativo && _jsx(Badge, { variant: "outline", children: "Inativo" })] }), _jsx("span", { className: "text-sm text-muted-foreground", children: summary })] }), canEdit && (_jsxs("div", { className: "flex shrink-0 items-center gap-2 max-sm:w-full max-sm:justify-end", "data-testid": "plan-row-actions", children: [_jsx(Switch, { role: "switch", "aria-label": locked ? PLAN_DEFAULT_LOCKED_MESSAGE : `Plano ${plan.nome} ativo`, checked: plan.ativo, disabled: locked, onCheckedChange: onToggle }), _jsx(IconAction, { icon: Pencil, label: `Editar o plano ${plan.nome}`, onClick: onEdit }), _jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive", "aria-label": locked ? PLAN_DEFAULT_LOCKED_MESSAGE : canRemove ? `Excluir o plano ${plan.nome}` : "Mantenha ao menos um plano", disabled: !canRemove || locked, onClick: onRemove, children: _jsx(Trash2, { className: "h-4 w-4", "aria-hidden": true }) })] }))] }));
}
const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `plano-${Date.now()}`);
/**
 * Lista de planos (ordem = ordem de exibição): adicionar, editar, ativar/inativar, reordenar e excluir. Grava a lista
 * inteira (ao menos um plano) pelo rodapé único "Desfazer"/"Salvar" da página da integração. Sem edição, só a leitura.
 */
export function PlansEditor({ settings, canEdit, options }) {
    const save = useSavePlans();
    const [planos, setPlanos] = useState(settings.planos);
    const [extras, setExtras] = useState(() => extrasOf(settings));
    const [editing, setEditing] = useState(null);
    const [removing, setRemoving] = useState(null);
    const [error, setError] = useState(null);
    const dirty = JSON.stringify(planos) !== JSON.stringify(settings.planos) || JSON.stringify(extras) !== JSON.stringify(extrasOf(settings));
    const { PlanForm, Extras: ExtrasFields, UnsavedGuard: Guard } = options;
    const persist = async () => {
        const parsed = options.updateSchema.safeParse({ planos, ...extras, version: settings.version });
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? "Revise os planos");
            return false;
        }
        setError(null);
        try {
            await save.mutateAsync(parsed.data);
            return true;
        }
        catch {
            return false;
        }
    };
    const undo = () => {
        setPlanos(settings.planos);
        setExtras(extrasOf(settings));
        setError(null);
    };
    useSectionDraft({ dirty, pending: save.isPending, save: persist, undo });
    const addPlan = () => setEditing({ plan: options.emptyPlan(newId()), isNew: true });
    const row = (plan, drag) => (_jsx(PlanRow, { plan: plan, summary: options.summary(plan), drag: drag, canEdit: canEdit, canRemove: planos.length > 1, onToggle: (ativo) => setPlanos((list) => list.map((item) => (item.id === plan.id ? { ...item, ativo } : item))), onEdit: () => setEditing({ plan, isNew: false }), onRemove: () => setRemoving(plan) }));
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [planos.length === 0 ? (_jsx(EmptyState, { icon: FileText, title: "Nenhum plano cadastrado", description: options.texts?.emptyDescription ?? "Sem planos ativos, a seção Planos não aparece na página de apresentação.", children: canEdit && (_jsxs(Button, { type: "button", onClick: addPlan, children: [_jsx(Plus, { "aria-hidden": true }), "Adicionar plano"] })) })) : canEdit ? (_jsx(SortableList, { items: planos, getId: (plan) => plan.id, label: "Planos", handleLabel: (plan) => `Arrastar o plano ${plan.nome}`, handleTooltip: options.texts?.reorderTooltip ?? "Arraste para mudar a ordem de exibição", onReorder: (ids) => setPlanos((list) => reorderPlans(list, ids)), renderItem: (plan, drag) => row(plan, drag) })) : (_jsx("ul", { className: "flex flex-col gap-2", "aria-label": "Planos", children: planos.map((plan) => (_jsx("li", { children: row(plan) }, plan.id))) })), error && (_jsx("p", { role: "alert", className: "text-sm text-destructive", children: error })), canEdit && planos.length > 0 && (_jsx("div", { className: "flex", children: _jsxs(Button, { type: "button", variant: "outline", onClick: addPlan, children: [_jsx(Plus, { "aria-hidden": true }), "Adicionar plano"] }) })), ExtrasFields && _jsx(ExtrasFields, { value: extras, onChange: setExtras, disabled: !canEdit }), _jsx(PlanForm, { plan: editing?.plan ?? null, isNew: editing?.isNew ?? false, isCurrentDefault: Boolean(editing && planos.find((item) => item.id === editing.plan.id)?.padrao), onClose: () => setEditing(null), onSubmit: (plan) => {
                    setPlanos((list) => upsertPlan(list, plan));
                    setEditing(null);
                } }), _jsx(AlertDialog, { open: removing !== null, onOpenChange: (open) => !open && setRemoving(null), children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Excluir plano?" }), _jsx(AlertDialogDescription, { children: `O plano ${removing?.nome ?? ""} sai da lista. A exclusão só vale ao salvar.` })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { className: "bg-destructive text-destructive-foreground hover:bg-destructive/90", onClick: () => {
                                        setPlanos((list) => list.filter((item) => item.id !== removing?.id));
                                        setRemoving(null);
                                    }, children: "Excluir" })] })] }) }), Guard && _jsx(Guard, { dirty: dirty, enabled: canEdit, onDiscard: undo, onSave: persist })] }));
}
/** Card dos planos: carregando, erro com "Tentar novamente", a lista e o rodapé do app. */
export function PlansCard({ readOnly = false, options }) {
    const query = usePlansSettings();
    usePlansRealtime();
    const target = useTargetProps("planos.lista");
    const canEdit = !readOnly;
    const Footer = options.Footer;
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.05 }, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: options.texts?.title ?? "Planos" }), _jsx(CardDescription, { children: options.texts?.description ?? "Preço, período e benefícios de cada plano. Só os ativos aparecem, nesta ordem." })] }), _jsx(CardContent, { children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsx(motion.div, { children: _jsx(Skeleton, { className: "h-48 w-full" }) }, "loading")) : query.isError || !query.data ? (_jsx(motion.div, { children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar os planos", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : (_jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.18 }, children: [_jsx(PlansEditor, { settings: query.data, canEdit: canEdit, options: options }, query.data.version), Footer && (_jsx("div", { className: "mt-4 border-t pt-4", children: _jsx(Footer, { canEdit: canEdit }) }))] }, `ok-${query.data.version}`)) }) })] }) }));
}
/** Adaptador de cliente: o card dos planos no editor padrão (o rodapé da página grava a lista). */
export function planosClient(options) {
    return defineIntegrationClient({ id: PLANOS_INTEGRATION_ID, cards: ({ readOnly }) => _jsx(PlansCard, { readOnly: readOnly, options: options }) });
}
