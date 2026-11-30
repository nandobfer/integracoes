"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useState } from "react";
import { AlertTriangle, Send, Undo2, Users } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { apiErrorMessage } from "../../../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../../react/ui/alert-dialog.js";
import { Button } from "../../../../react/ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../react/ui/dialog.js";
import { Input } from "../../../../react/ui/input.js";
import { Label } from "../../../../react/ui/label.js";
import { Skeleton } from "../../../../react/ui/skeleton.js";
import { LANDING_PUBLISH_NOTES_MAX } from "../../editor-contract.js";
import { landingEditorApi, landingEditorKeys, useLandingDraftSummary } from "./api.js";
import { useLandingEditor } from "./controller.js";
/** Quem mais está no editor (presença), para a confirmação de publicar e de descartar. */
function OthersNotice({ others }) {
    if (!others.length)
        return null;
    return (_jsxs("p", { className: "flex gap-2 rounded-md bg-warning/15 px-3 py-2 text-sm text-foreground", children: [_jsx(Users, { "aria-hidden": true, className: "mt-0.5 size-4 shrink-0" }), _jsxs("span", { children: ["Tamb\u00E9m est\u00E3o no editor: ", others.join(", "), ". Elas ser\u00E3o avisadas."] })] }));
}
/** "Publicar nova versão": resumo do que muda, número da versão, resumo opcional e confirmação. */
export function PublishDialog({ open, onOpenChange, others }) {
    const editor = useLandingEditor();
    const queryClient = useQueryClient();
    const notesId = useId();
    const [notas, setNotas] = useState("");
    const [publishing, setPublishing] = useState(false);
    const ready = open && editor.saveStatus === "salvo";
    const summary = useLandingDraftSummary(editor.revisao, ready);
    useEffect(() => {
        if (open) {
            setNotas("");
            if (editor.saveStatus !== "salvo")
                editor.retrySave();
        }
        // Abrir a confirmação força o salvamento pendente (o que se publica é o rascunho gravado).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);
    const unchanged = summary.data?.texto === "Sem alterações";
    const publish = async () => {
        setPublishing(true);
        try {
            const { versao } = await landingEditorApi.publish({ revisao: editor.revisao, notas: notas.trim() });
            toast.success(`Versão ${versao} publicada. A página de apresentação já mudou.`);
            onOpenChange(false);
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.all });
        }
        catch (error) {
            toast.error(apiErrorMessage(error, "Não foi possível publicar a nova versão."));
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.summary(editor.revisao) });
        }
        finally {
            setPublishing(false);
        }
    };
    return (_jsx(Dialog, { open: open, onOpenChange: (next) => !publishing && onOpenChange(next), children: _jsxs(DialogContent, { children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Publicar nova vers\u00E3o?" }), _jsx(DialogDescription, { children: summary.data ? `A página de apresentação passa a usar a versão ${summary.data.proximaVersao} na hora. Versões publicadas não mudam e podem ser restauradas depois.` : "Conferindo o rascunho…" })] }), !ready || summary.isLoading ? (_jsx(Skeleton, { className: "h-16 w-full" })) : summary.isError ? (_jsx("p", { role: "alert", className: "text-sm text-destructive", children: apiErrorMessage(summary.error, "Não foi possível resumir o rascunho.") })) : (_jsxs("div", { className: "flex flex-col gap-3", children: [_jsx("p", { className: "rounded-md bg-muted px-3 py-2 text-sm", "data-testid": "landing-publish-summary", children: summary.data?.texto }), summary.data?.avisos.map((aviso) => (_jsxs("p", { className: "flex gap-2 rounded-md bg-warning/15 px-3 py-2 text-sm", children: [_jsx(AlertTriangle, { "aria-hidden": true, className: "mt-0.5 size-4 shrink-0" }), aviso] }, aviso))), _jsx(OthersNotice, { others: others }), unchanged ? (_jsx("p", { role: "alert", className: "text-sm text-destructive", children: "O conte\u00FAdo \u00E9 igual ao da vers\u00E3o vigente." })) : (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: notesId, children: "Resumo das mudan\u00E7as (opcional)" }), _jsx(Input, { id: notesId, value: notas, maxLength: LANDING_PUBLISH_NOTES_MAX, onChange: (event) => setNotas(event.target.value) })] }))] })), _jsxs(DialogFooter, { children: [_jsx(Button, { type: "button", variant: "outline", disabled: publishing, onClick: () => onOpenChange(false), children: "Cancelar" }), _jsxs(Button, { type: "button", disabled: !ready || !summary.data || unchanged || publishing, onClick: () => void publish(), children: [_jsx(Send, { "aria-hidden": true }), publishing ? "Publicando…" : summary.data ? `Publicar versão ${summary.data.proximaVersao}` : "Publicar"] })] })] }) }));
}
/** "Descartar o rascunho": volta à versão vigente (com confirmação e a lista de quem está editando). */
export function DiscardDialog({ open, onOpenChange, others }) {
    const editor = useLandingEditor();
    const queryClient = useQueryClient();
    const [busy, setBusy] = useState(false);
    const discard = async () => {
        setBusy(true);
        try {
            const draft = await landingEditorApi.discard();
            editor.resetDraft({ documento: draft.documento, revisao: draft.revisao });
            toast.success(editor.state.vigente ? `Rascunho descartado: voltou à versão ${editor.state.vigente.versao}.` : "Rascunho descartado: voltou ao conteúdo de fábrica.");
            onOpenChange(false);
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.state() });
        }
        catch (error) {
            toast.error(apiErrorMessage(error, "Não foi possível descartar o rascunho."));
        }
        finally {
            setBusy(false);
        }
    };
    return (_jsx(AlertDialog, { open: open, onOpenChange: (next) => !busy && onOpenChange(next), children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Descartar o rascunho?" }), _jsxs(AlertDialogDescription, { children: [editor.state.vigente ? `As alterações não publicadas se perdem e o rascunho volta à versão ${editor.state.vigente.versao}.` : "As alterações não publicadas se perdem e o rascunho volta ao conteúdo de fábrica.", " Isso n\u00E3o pode ser desfeito."] })] }), _jsx(OthersNotice, { others: others }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { disabled: busy, children: "Cancelar" }), _jsxs(AlertDialogAction, { disabled: busy, onClick: (event) => {
                                event.preventDefault();
                                void discard();
                            }, children: [_jsx(Undo2, { "aria-hidden": true }), busy ? "Descartando…" : "Descartar"] })] })] }) }));
}
