"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArchiveRestore, Eye, FileText, Send, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { integrationDebugChannel } from "../../core/definition.js";
import { defineIntegrationClient } from "../../react/adapter.js";
import { cardMotion } from "../../react/central/detail/draft.js";
import { EmptyState } from "../../react/feedback/EmptyState.js";
import { ErrorState } from "../../react/feedback/ErrorState.js";
import { useTargetProps } from "../../react/provider.js";
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog.js";
import { Badge } from "../../react/ui/badge.js";
import { Button } from "../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card.js";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../react/ui/dialog.js";
import { Input } from "../../react/ui/input.js";
import { Label } from "../../react/ui/label.js";
import { Skeleton } from "../../react/ui/skeleton.js";
import { LandingEditorScreen } from "./react/editor/LandingEditor.js";
import { LANDING_INTEGRATION_ID, LANDING_NOTES_MAX, LANDING_PUBLISHED_EVENT, LANDING_UNCHANGED_MESSAGE, sameContentBySchema } from "./index.js";
export { LandingEditorScreen, LandingPreviewSkeleton } from "./react/editor/LandingEditor.js";
export { LandingEditorProvider, useLandingEditor } from "./react/editor/controller.js";
export { landingEditorApi, landingEditorKeys, useLandingEditorState } from "./react/editor/api.js";
export { LandingDraftSync, LANDING_SAVE_DELAY_MS } from "./react/editor/sync.js";
export { PreviewFrame, previewScale, LANDING_DEVICE_WIDTH, LANDING_ZOOM_LEVELS } from "./react/editor/PreviewFrame.js";
export * from "./react/editor/commands.js";
export const landingKeys = { all: ["landing"], overview: () => ["landing", "overview"], version: (versao) => ["landing", "version", versao] };
// Não use `/integrations/landing`: é a rota do detalhe genérico da integração.
const BASE = "/integrations/landing/versions";
export const formatLandingDateTime = (iso) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
export function useLandingOverview(enabled = true) {
    return useQuery({ queryKey: landingKeys.overview(), enabled, queryFn: async () => unwrapApi((await integrationsApi().get(BASE)).data) });
}
const fetchVersion = async (versao) => unwrapApi((await integrationsApi().get(BASE, { params: { versao } })).data);
export function useLandingVersion(versao) {
    return useQuery({ queryKey: landingKeys.version(versao ?? 0), enabled: versao !== null, queryFn: () => fetchVersion(versao) });
}
/** Conteúdo de uma versão sob demanda (o "Restaurar" do histórico), pelo mesmo cache do "Ver". */
export function useFetchLandingVersion() {
    const queryClient = useQueryClient();
    return (versao) => queryClient.fetchQuery({ queryKey: landingKeys.version(versao), queryFn: () => fetchVersion(versao) });
}
export function usePublishLanding() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input) => unwrapApi((await integrationsApi().post(BASE, input)).data),
        onSuccess: ({ versao }) => {
            toast.success(`Versão ${versao} publicada`);
            void queryClient.invalidateQueries({ queryKey: landingKeys.all });
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, "Não foi possível publicar a nova versão"));
            void queryClient.invalidateQueries({ queryKey: landingKeys.overview() });
        },
    });
}
/** Nova versão publicada por outra pessoa: o card recarrega a vigente e o histórico. */
export function useLandingRealtime(enabled = true) {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!enabled || !isRealtimeAvailable())
            return;
        const name = integrationDebugChannel(LANDING_INTEGRATION_ID);
        const channel = acquireChannel(name);
        const refresh = () => void queryClient.invalidateQueries({ queryKey: landingKeys.all });
        channel.bind(LANDING_PUBLISHED_EVENT, refresh);
        return () => {
            channel.unbind(LANDING_PUBLISHED_EVENT, refresh);
            releaseChannel(name);
        };
    }, [enabled, queryClient]);
}
/** Confirmação padrão (publicar, substituir o rascunho). */
function Confirm({ open, onOpenChange, title, description, confirmLabel, onConfirm }) {
    return (_jsx(AlertDialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: title }), _jsx(AlertDialogDescription, { children: description })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { onClick: onConfirm, children: confirmLabel })] })] }) }));
}
/**
 * Rascunho da próxima versão, a partir da vigente (ou do conteúdo de fábrica). "Voltar para a vigente" descarta o
 * rascunho; restaurar uma versão do histórico a carrega no rascunho, para publicar como versão nova. Nada do histórico
 * se perde. Conteúdo igual ao da vigente não é publicado. Sem `<form>`: o card fica dentro do formulário da integração.
 */
export function LandingDraftEditor({ vigente, options, handleRef }) {
    const publish = usePublishLanding();
    const base = { conteudo: vigente?.conteudo ?? options.defaultContent, notas: "" };
    const form = useForm({ resolver: zodResolver(options.publishSchema), defaultValues: base, mode: "onChange" });
    const { errors, isDirty } = form.formState;
    const [pending, setPending] = useState(null);
    const [unchanged, setUnchanged] = useState(false);
    const [restoredFrom, setRestoredFrom] = useState(null);
    const [replacing, setReplacing] = useState(null);
    const Fields = options.Fields;
    const Guard = options.UnsavedGuard;
    const contentSchema = options.contentSchema ?? options.publishSchema.shape?.conteudo;
    const backToCurrent = () => {
        form.reset(base);
        setUnchanged(false);
        setRestoredFrom(null);
    };
    const applyRestore = (version) => {
        // A vigente continua como base: o rascunho fica "alterado" e "Voltar para a vigente" desfaz.
        form.reset({ conteudo: version.conteudo, notas: "" }, { keepDefaultValues: true });
        setUnchanged(false);
        setRestoredFrom(version.versao);
    };
    useImperativeHandle(handleRef, () => ({
        restore: (version) => {
            if (form.formState.isDirty)
                setReplacing(version);
            else
                applyRestore(version);
        },
    }));
    const requestPublish = () => void form.handleSubmit((values) => {
        const output = options.publishSchema.parse(values);
        const same = contentSchema ? sameContentBySchema(contentSchema, output.conteudo, base.conteudo) : JSON.stringify(output.conteudo) === JSON.stringify(base.conteudo);
        setUnchanged(same);
        if (!same)
            setPending(output);
    })();
    const next = (vigente?.versao ?? 0) + 1;
    return (_jsxs("div", { role: "group", className: "flex flex-col gap-4", "aria-label": "Nova vers\u00E3o da p\u00E1gina de apresenta\u00E7\u00E3o", children: [_jsx(AnimatePresence, { initial: false, children: restoredFrom !== null && (_jsxs(motion.p, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, className: "overflow-hidden rounded-md bg-muted px-3 py-2 text-sm", role: "status", children: ["Rascunho com o conte\u00FAdo da vers\u00E3o ", restoredFrom, ". Publique para que ele volte a valer, como vers\u00E3o ", next, "."] }, "restored")) }), _jsx(Fields, { form: form, disabled: publish.isPending }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "landing-notas", children: "Resumo das mudan\u00E7as (opcional)" }), _jsx(Input, { id: "landing-notas", maxLength: LANDING_NOTES_MAX, disabled: publish.isPending, "aria-invalid": Boolean(errors.notas) || undefined, ...form.register("notas") }), errors.notas?.message && _jsx("p", { className: "text-xs text-destructive", children: errors.notas.message })] }), unchanged && (_jsx("p", { role: "alert", className: "text-sm text-destructive", children: LANDING_UNCHANGED_MESSAGE })), _jsxs("div", { className: "flex flex-wrap justify-end gap-2 border-t pt-4", children: [_jsxs(Button, { type: "button", variant: "outline", disabled: !isDirty || publish.isPending, onClick: backToCurrent, children: [_jsx(Undo2, { "aria-hidden": true }), vigente ? "Voltar para a vigente" : "Voltar para o de fábrica"] }), _jsxs(Button, { type: "button", disabled: !isDirty || publish.isPending, onClick: requestPublish, children: [_jsx(Send, { "aria-hidden": true }), publish.isPending ? "Publicando…" : "Publicar nova versão"] })] }), _jsx(Confirm, { open: pending !== null, onOpenChange: (open) => !open && setPending(null), title: "Publicar nova vers\u00E3o?", description: `A página de apresentação passa a usar a versão ${next} imediatamente. Versões publicadas não podem ser editadas, mas qualquer uma pode ser restaurada depois.`, confirmLabel: "Publicar", onConfirm: () => {
                    if (pending)
                        void publish.mutateAsync(pending).catch(() => undefined);
                    setPending(null);
                } }), _jsx(Confirm, { open: replacing !== null, onOpenChange: (open) => !open && setReplacing(null), title: "Substituir o rascunho?", description: `As alterações que ainda não foram publicadas serão trocadas pelo conteúdo da versão ${replacing?.versao ?? ""}.`, confirmLabel: "Substituir", onConfirm: () => {
                    if (replacing)
                        applyRestore(replacing);
                    setReplacing(null);
                } }), Guard && _jsx(Guard, { dirty: isDirty, onDiscard: backToCurrent })] }));
}
/** Versões publicadas (da mais nova para a mais antiga), cada uma com "Ver" e, para quem publica, "Restaurar". */
export function LandingHistoryList({ historico, vigente, onView, onRestore, restoring }) {
    if (!historico.length)
        return _jsx(EmptyState, { icon: FileText, title: "Nenhuma vers\u00E3o publicada", description: "A p\u00E1gina de apresenta\u00E7\u00E3o usa os textos de f\u00E1brica at\u00E9 a primeira publica\u00E7\u00E3o." });
    return (_jsx("ul", { className: "divide-y rounded-md border", "aria-label": "Vers\u00F5es publicadas", children: _jsx(AnimatePresence, { initial: false, children: historico.map((item) => (_jsxs(motion.li, { layout: "position", initial: { opacity: 0 }, animate: { opacity: 1 }, className: "flex flex-wrap items-center justify-between gap-3 px-3 py-2", children: [_jsxs("span", { className: "flex min-w-0 flex-col", children: [_jsxs("span", { className: "flex items-center gap-2 font-medium", children: ["Vers\u00E3o ", item.versao, item.versao === vigente && _jsx(Badge, { variant: "success", children: "Vigente" })] }), _jsxs("span", { className: "truncate text-sm text-muted-foreground", children: [formatLandingDateTime(item.publicadoEm), item.publicadoPorNome ? ` · ${item.publicadoPorNome}` : "", item.notas ? ` · ${item.notas}` : ""] })] }), _jsxs("span", { className: "flex shrink-0 gap-2", children: [_jsxs(Button, { type: "button", size: "sm", variant: "ghost", "aria-label": `Ver versão ${item.versao}`, onClick: () => onView(item.versao), children: [_jsx(Eye, { "aria-hidden": true }), "Ver"] }), onRestore && (_jsxs(Button, { type: "button", size: "sm", variant: "ghost", "aria-label": `Restaurar a versão ${item.versao} no rascunho`, disabled: restoring === item.versao, onClick: () => onRestore(item.versao), children: [_jsx(ArchiveRestore, { "aria-hidden": true }), restoring === item.versao ? "Restaurando…" : "Restaurar"] }))] })] }, item.versao))) }) }));
}
/** Conteúdo de uma versão publicada (o "Ver" do histórico), com "Restaurar no rascunho" para quem publica. */
export function LandingVersionModal({ versao, onClose, onRestore, Preview }) {
    const query = useLandingVersion(versao);
    const data = query.data;
    return (_jsx(Dialog, { open: versao !== null, onOpenChange: (open) => !open && onClose(), children: _jsxs(DialogContent, { className: "max-w-3xl", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: `Versão ${versao ?? ""}` }), _jsx(DialogDescription, { children: data ? `Publicada em ${formatLandingDateTime(data.publicadoEm)}${data.publicadoPorNome ? ` por ${data.publicadoPorNome}` : ""}` : "Carregando…" })] }), query.isError ? (_jsx("p", { role: "alert", className: "text-sm text-destructive", children: apiErrorMessage(query.error, "Não foi possível carregar a versão") })) : data ? (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsx("div", { className: "max-h-[60vh] overflow-y-auto pr-2", children: _jsx(Preview, { content: data.conteudo }) }), onRestore && (_jsx("div", { className: "flex justify-end border-t pt-4", children: _jsxs(Button, { type: "button", onClick: () => onRestore(data), children: [_jsx(ArchiveRestore, { "aria-hidden": true }), "Restaurar no rascunho"] }) }))] })) : (_jsx(Skeleton, { className: "h-64 w-full" }))] }) }));
}
function Section({ title, description, delay, target, children }) {
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay }, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: title }), description && _jsx(CardDescription, { children: description })] }), _jsx(CardContent, { children: children })] }) }));
}
/**
 * Página de apresentação versionada: cada publicação é uma versão imutável; qualquer versão pode ser vista e restaurada
 * no rascunho para virar a versão seguinte. Sem permissão de publicar (`readOnly`), só a prévia da vigente.
 */
export function LandingCard({ readOnly = false, options }) {
    const query = useLandingOverview();
    useLandingRealtime();
    const fetchVersion = useFetchLandingVersion();
    const [viewing, setViewing] = useState(null);
    const [restoring, setRestoring] = useState(null);
    const editor = useRef(null);
    const contentTarget = useTargetProps("landing.conteudo");
    const historyTarget = useTargetProps("landing.historico");
    const Preview = options.Preview;
    const canEdit = !readOnly;
    const vigente = query.data?.vigente ?? null;
    const description = vigente
        ? `Versão vigente: ${vigente.versao}, publicada em ${formatLandingDateTime(vigente.publicadoEm)}${vigente.publicadoPorNome ? ` por ${vigente.publicadoPorNome}` : ""}. Publicar gera uma nova versão, que vale na página na hora.`
        : "Nenhuma versão publicada: a página usa os textos de fábrica. Publicar gera a versão 1.";
    const restoreVersion = async (versao) => {
        setRestoring(versao);
        try {
            editor.current?.restore(await fetchVersion(versao));
        }
        catch (error) {
            toast.error(apiErrorMessage(error, "Não foi possível carregar a versão"));
        }
        finally {
            setRestoring(null);
        }
    };
    return (_jsxs(_Fragment, { children: [_jsx(Section, { title: "P\u00E1gina de apresenta\u00E7\u00E3o", description: query.data ? description : undefined, delay: 0.05, target: contentTarget, children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsx(motion.div, { children: _jsx(Skeleton, { className: "h-96 w-full" }) }, "loading")) : query.isError || !query.data ? (_jsx(motion.div, { children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a p\u00E1gina de apresenta\u00E7\u00E3o", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : (_jsx(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.18 }, children: canEdit ? _jsx(LandingDraftEditor, { handleRef: editor, vigente: vigente, options: options }, vigente?.versao ?? 0) : _jsx(Preview, { content: vigente?.conteudo ?? options.defaultContent }) }, `ok-${vigente?.versao ?? 0}`)) }) }), query.data && (_jsx(Section, { title: "Hist\u00F3rico de vers\u00F5es", description: "Vers\u00F5es publicadas n\u00E3o mudam. Restaurar leva o conte\u00FAdo ao rascunho, para publicar como vers\u00E3o nova.", delay: 0.1, target: historyTarget, children: _jsx(LandingHistoryList, { historico: query.data.historico, vigente: vigente?.versao ?? null, onView: setViewing, onRestore: canEdit ? (versao) => void restoreVersion(versao) : undefined, restoring: restoring }) })), _jsx(LandingVersionModal, { versao: viewing, Preview: Preview, onClose: () => setViewing(null), onRestore: canEdit
                    ? (version) => {
                        setViewing(null);
                        editor.current?.restore(version);
                    }
                    : undefined })] }));
}
/**
 * Adaptador de cliente: os cards da Landing Page no editor padrão. Com `editor`, a tela inteira é a prévia editável
 * (as capacidades vêm do servidor); sem ele, o rascunho em formulário de sempre.
 */
export function landingClient(options) {
    if ("editor" in options) {
        const editor = options.editor;
        // O editor publica por conta própria e ocupa a área visível: sem o rodapé "Desfazer"/"Salvar" da central embaixo.
        return defineIntegrationClient({ id: LANDING_INTEGRATION_ID, cards: () => _jsx(LandingEditorScreen, { options: editor }), formActions: false });
    }
    return defineIntegrationClient({ id: LANDING_INTEGRATION_ID, cards: ({ readOnly }) => _jsx(LandingCard, { readOnly: readOnly, options: options }) });
}
export { landingAiAgentTabs } from "./react/agents.js";
