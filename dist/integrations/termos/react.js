"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Eye, FileText } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { integrationDebugChannel } from "../../core/definition.js";
import { defineIntegrationClient } from "../../react/adapter.js";
import { cardMotion } from "../../react/central/detail/draft.js";
import { EmptyState } from "../../react/feedback/EmptyState.js";
import { ErrorState } from "../../react/feedback/ErrorState.js";
import { cn } from "../../react/lib/utils.js";
import { useTargetProps } from "../../react/provider.js";
import { MarkdownText } from "./react/markdown.js";
import { LegalAiButton } from "./react/ai/LegalAiButton.js";
export { LegalAiButton, LEGAL_AI_READ_ONLY_MESSAGE } from "./react/ai/LegalAiButton.js";
export { LegalAiDialog } from "./react/ai/LegalAiDialog.js";
export { LegalAiProposalReview } from "./react/ai/LegalAiProposalReview.js";
export { LegalAiQuestion, legalAiAnswerBlock } from "./react/ai/LegalAiQuestion.js";
export { legalAiKeys, useLegalAiActions, useLegalAiRealtime, useLegalAiState } from "./react/ai/useLegalAi.js";
export { termosAiAgentTabs } from "./react/agents.js";
import { acquireChannel, apiErrorMessage, integrationsApi, isRealtimeAvailable, releaseChannel, unwrapApi } from "../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog.js";
import { Badge } from "../../react/ui/badge.js";
import { Button } from "../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card.js";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../react/ui/dialog.js";
import { Input } from "../../react/ui/input.js";
import { Label } from "../../react/ui/label.js";
import { OptionTabs } from "../../react/ui/option-tabs.js";
import { Skeleton } from "../../react/ui/skeleton.js";
import { Textarea } from "../../react/ui/textarea.js";
import { LEGAL_NOTES_MAX, LEGAL_PUBLISHED_EVENT, TERMOS_INTEGRATION_ID, legalPublishSchema } from "./index.js";
export const legalKeys = { all: ["legal"], overview: () => ["legal", "overview"], version: (versao) => ["legal", "version", versao] };
const BASE = "/integrations/termos/versions";
export const formatLegalDateTime = (iso) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
export function useLegalOverview() {
    return useQuery({ queryKey: legalKeys.overview(), queryFn: async () => unwrapApi((await integrationsApi().get(BASE)).data) });
}
export function useLegalVersion(versao) {
    return useQuery({ queryKey: legalKeys.version(versao ?? 0), enabled: versao !== null, queryFn: async () => unwrapApi((await integrationsApi().get(BASE, { params: { versao } })).data) });
}
export function usePublishLegal() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input) => unwrapApi((await integrationsApi().post(BASE, input)).data),
        onSuccess: ({ versao }) => {
            toast.success(`Versão ${versao} publicada`);
            void queryClient.invalidateQueries({ queryKey: legalKeys.all });
        },
        onError: (error) => {
            toast.error(apiErrorMessage(error, "Não foi possível publicar a nova versão"));
            void queryClient.invalidateQueries({ queryKey: legalKeys.overview() });
        },
    });
}
/** Nova versão publicada por outra pessoa: o card recarrega a vigente e o histórico. */
export function useLegalRealtime() {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!isRealtimeAvailable())
            return;
        const name = integrationDebugChannel(TERMOS_INTEGRATION_ID);
        const channel = acquireChannel(name);
        const refresh = () => void queryClient.invalidateQueries({ queryKey: legalKeys.all });
        channel.bind(LEGAL_PUBLISHED_EVENT, refresh);
        return () => {
            channel.unbind(LEGAL_PUBLISHED_EVENT, refresh);
            releaseChannel(name);
        };
    }, [queryClient]);
}
/** Termos de uso e política de privacidade em abas (somente leitura). */
export function LegalTexts({ termosDeUso, politicaPrivacidade, scrollable = false }) {
    const [doc, setDoc] = useState("termos");
    return (_jsxs("div", { className: "flex flex-col gap-3", children: [_jsx(OptionTabs, { "aria-label": "Documentos", options: [{ value: "termos", label: "Termos de uso" }, { value: "privacidade", label: "Política de privacidade" }], value: doc, onChange: setDoc }), _jsx("div", { className: cn("rounded-md border bg-muted/30 p-4", scrollable && "max-h-[50vh] overflow-y-auto"), children: _jsx(MarkdownText, { children: doc === "termos" ? termosDeUso : politicaPrivacidade }) })] }));
}
/** Campo de Markdown padrão: editar no texto longo do app ou ver o resultado. */
const DefaultMarkdownField = ({ id, label, value, onChange, error, disabled }) => {
    const [mode, setMode] = useState("editar");
    return (_jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx(Label, { htmlFor: id, children: label }), _jsx(OptionTabs, { "aria-label": `Modo de ${label.toLowerCase()}`, options: [{ value: "editar", label: "Editar" }, { value: "ver", label: "Visualizar" }], value: mode, onChange: setMode })] }), mode === "editar" ? (_jsx(Textarea, { id: id, rows: 12, value: value, onChange: (event) => onChange(event.target.value), disabled: disabled, "aria-invalid": Boolean(error) || undefined })) : (_jsx("div", { className: "min-h-40 rounded-md border bg-muted/30 p-4", children: _jsx(MarkdownText, { children: value }) })), error && _jsx("p", { className: "text-xs text-destructive", children: error })] }));
};
/**
 * Rascunho da próxima versão, a partir da vigente. Publicar exige confirmação: todos os usuários, inclusive quem
 * publica, precisam aceitar a nova versão. Textos iguais aos da vigente não são publicados. Sem `<form>`.
 */
export function LegalTermsEditor({ vigente, options }) {
    const publish = usePublishLegal();
    const [confirming, setConfirming] = useState(false);
    const [unchanged, setUnchanged] = useState(false);
    const base = { termosDeUso: vigente?.termosDeUso ?? "", politicaPrivacidade: vigente?.politicaPrivacidade ?? "", notas: "" };
    const form = useForm({ resolver: zodResolver(legalPublishSchema), defaultValues: base, mode: "onChange" });
    const { errors, isDirty } = form.formState;
    const Field = options.MarkdownField ?? DefaultMarkdownField;
    const Guard = options.UnsavedGuard;
    const requestPublish = form.handleSubmit((values) => {
        const same = vigente && values.termosDeUso.trim() === vigente.termosDeUso && values.politicaPrivacidade.trim() === vigente.politicaPrivacidade;
        setUnchanged(Boolean(same));
        if (!same)
            setConfirming(true);
    });
    return (_jsxs("div", { role: "group", className: "flex flex-col gap-4", "aria-label": "Nova vers\u00E3o dos termos", children: [_jsx(Controller, { control: form.control, name: "termosDeUso", render: ({ field }) => _jsx(Field, { id: "legal-termos", label: "Termos de uso", value: field.value, onChange: field.onChange, error: errors.termosDeUso?.message, disabled: publish.isPending }) }), _jsx(Controller, { control: form.control, name: "politicaPrivacidade", render: ({ field }) => _jsx(Field, { id: "legal-privacidade", label: "Pol\u00EDtica de privacidade", value: field.value, onChange: field.onChange, error: errors.politicaPrivacidade?.message, disabled: publish.isPending }) }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "legal-notas", children: "Resumo das mudan\u00E7as (opcional)" }), _jsx(Input, { id: "legal-notas", maxLength: LEGAL_NOTES_MAX, disabled: publish.isPending, ...form.register("notas") }), errors.notas?.message && _jsx("p", { className: "text-xs text-destructive", children: errors.notas.message })] }), unchanged && (_jsx("p", { role: "alert", className: "text-sm text-destructive", children: "Os textos s\u00E3o iguais aos da vers\u00E3o vigente." })), _jsxs("div", { className: "flex flex-wrap justify-end gap-2 border-t pt-4", children: [_jsx(Button, { type: "button", variant: "outline", disabled: !isDirty || publish.isPending, onClick: () => {
                            form.reset(base);
                            setUnchanged(false);
                        }, children: "Desfazer" }), _jsx(Button, { type: "button", disabled: !isDirty || publish.isPending, onClick: () => void requestPublish(), children: publish.isPending ? "Publicando…" : "Publicar nova versão" })] }), _jsx(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Publicar nova vers\u00E3o?" }), _jsx(AlertDialogDescription, { children: `Todos os usuários, inclusive você, precisarão aceitar a versão ${(vigente?.versao ?? 0) + 1} no próximo acesso. Versões publicadas não podem ser editadas.` })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { onClick: () => void publish.mutateAsync(form.getValues()).catch(() => undefined), children: "Publicar" })] })] }) }), Guard && _jsx(Guard, { dirty: isDirty, onDiscard: () => form.reset(base) })] }));
}
/** Versões publicadas (da mais nova para a mais antiga), cada uma com "Ver". */
export function LegalHistoryList({ historico, vigente, onView }) {
    if (!historico.length)
        return _jsx(EmptyState, { icon: FileText, title: "Nenhuma vers\u00E3o publicada", description: "Publique a primeira vers\u00E3o para abrir o cadastro de novos usu\u00E1rios." });
    return (_jsx("ul", { className: "divide-y rounded-md border", "aria-label": "Vers\u00F5es publicadas", children: _jsx(AnimatePresence, { initial: false, children: historico.map((item) => (_jsxs(motion.li, { initial: { opacity: 0 }, animate: { opacity: 1 }, className: "flex items-center justify-between gap-3 px-3 py-2", children: [_jsxs("span", { className: "flex min-w-0 flex-col", children: [_jsxs("span", { className: "flex items-center gap-2 font-medium", children: ["Vers\u00E3o ", item.versao, item.versao === vigente && _jsx(Badge, { variant: "success", children: "Vigente" })] }), _jsxs("span", { className: "truncate text-sm text-muted-foreground", children: [formatLegalDateTime(item.publicadoEm), item.publicadoPorNome ? ` · ${item.publicadoPorNome}` : "", item.notas ? ` · ${item.notas}` : ""] })] }), _jsxs(Button, { type: "button", size: "sm", variant: "ghost", "aria-label": `Ver versão ${item.versao}`, onClick: () => onView(item.versao), children: [_jsx(Eye, { className: "mr-1 h-4 w-4", "aria-hidden": true }), "Ver"] })] }, item.versao))) }) }));
}
/** Texto de uma versão publicada (o "Ver" do histórico). */
export function LegalVersionModal({ versao, onClose }) {
    const query = useLegalVersion(versao);
    const data = query.data;
    return (_jsx(Dialog, { open: versao !== null, onOpenChange: (open) => !open && onClose(), children: _jsxs(DialogContent, { className: "max-w-3xl", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: `Versão ${versao ?? ""}` }), _jsx(DialogDescription, { children: data ? `Publicada em ${formatLegalDateTime(data.publicadoEm)}${data.publicadoPorNome ? ` por ${data.publicadoPorNome}` : ""}` : "Carregando…" })] }), query.isError ? (_jsx("p", { role: "alert", className: "text-sm text-destructive", children: apiErrorMessage(query.error, "Não foi possível carregar a versão") })) : data ? (_jsx(LegalTexts, { termosDeUso: data.termosDeUso, politicaPrivacidade: data.politicaPrivacidade, scrollable: true })) : (_jsx(Skeleton, { className: "h-64 w-full" }))] }) }));
}
function Section({ title, description, delay, target, action, children }) {
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay }, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { className: action ? "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:space-y-0" : undefined, children: [_jsxs("div", { className: "flex min-w-0 flex-col gap-1.5", children: [_jsx(CardTitle, { children: title }), description && _jsx(CardDescription, { children: description })] }), action] }), _jsx(CardContent, { children: children })] }) }));
}
/**
 * Termos de uso e política de privacidade em Markdown: cada publicação é uma versão imutável que todos precisam
 * aceitar; histórico com o texto de cada versão. Só leitura: a vigente, sem edição.
 */
export function LegalTermsCard({ readOnly = false, options = {} }) {
    const query = useLegalOverview();
    useLegalRealtime();
    const [viewing, setViewing] = useState(null);
    const textTarget = useTargetProps("termos.textos");
    const historyTarget = useTargetProps("termos.historico");
    const vigente = query.data?.vigente ?? null;
    const description = vigente
        ? `Versão vigente: ${vigente.versao}, publicada em ${formatLegalDateTime(vigente.publicadoEm)}${vigente.publicadoPorNome ? ` por ${vigente.publicadoPorNome}` : ""}. Publicar gera uma nova versão e exige novo aceite de todos.`
        : (options.emptyDescription ?? "Nenhuma versão publicada: o cadastro de novos usuários fica fechado até a primeira publicação. Textos em Markdown.");
    return (_jsxs(_Fragment, { children: [_jsx(Section, { title: "Termos de uso e pol\u00EDtica de privacidade", description: query.data ? description : undefined, delay: 0.05, target: textTarget, action: options.ai && query.data ? _jsx(LegalAiButton, { readOnly: readOnly, vigente: vigente }) : undefined, children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsx(motion.div, { children: _jsx(Skeleton, { className: "h-96 w-full" }) }, "loading")) : query.isError || !query.data ? (_jsx(motion.div, { children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar os termos", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : (_jsx(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.18 }, children: !readOnly ? (_jsx(LegalTermsEditor, { vigente: vigente, options: options }, vigente?.versao ?? 0)) : vigente ? (_jsx(LegalTexts, { termosDeUso: vigente.termosDeUso, politicaPrivacidade: vigente.politicaPrivacidade })) : (_jsx("p", { className: "text-sm text-muted-foreground", children: "Nenhuma vers\u00E3o publicada." })) }, `ok-${vigente?.versao ?? 0}`)) }) }), query.data && (_jsx(Section, { title: "Hist\u00F3rico de vers\u00F5es", description: "Vers\u00F5es publicadas n\u00E3o mudam; cada aceite registra a vers\u00E3o e a data/hora.", delay: 0.1, target: historyTarget, children: _jsx(LegalHistoryList, { historico: query.data.historico, vigente: vigente?.versao ?? null, onView: setViewing }) })), _jsx(LegalVersionModal, { versao: viewing, onClose: () => setViewing(null) })] }));
}
/** Adaptador de cliente: o card dos termos no editor padrão. */
export function termosClient(options = {}) {
    return defineIntegrationClient({ id: TERMOS_INTEGRATION_ID, cards: ({ readOnly }) => _jsx(LegalTermsCard, { readOnly: readOnly, options: options }) });
}
