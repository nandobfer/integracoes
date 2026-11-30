"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, ArchiveRestore, ArrowLeft, Eye, FileText, RotateCcw, TriangleAlert } from "lucide-react";
import { EmptyState } from "../../../react/feedback/EmptyState.js";
import { ErrorState } from "../../../react/feedback/ErrorState.js";
import { apiErrorMessage } from "../../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../react/ui/alert-dialog.js";
import { Badge } from "../../../react/ui/badge.js";
import { Button } from "../../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardHeaderWithActions, CardTitle } from "../../../react/ui/card.js";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../react/ui/dialog.js";
import { Skeleton } from "../../../react/ui/skeleton.js";
import { Switch } from "../../../react/ui/switch.js";
import { GuideEditor } from "./GuideEditor.js";
import { useActivateGuideVersion, useGuideDetail, useGuideStatus, useGuideVersion } from "./hooks.js";
import { formatGuideDateTime, Notice, useGuiasOptions } from "./options.js";
function Confirm({ open, onOpenChange, title, description, confirmLabel, danger, onConfirm }) {
    return (_jsx(AlertDialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: title }), _jsx(AlertDialogDescription, { children: description })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { className: danger ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : undefined, onClick: onConfirm, children: confirmLabel })] })] }) }));
}
/** Ativo (exige versão publicada), arquivar (com confirmação) e desarquivar. Guia inativo ou arquivado não aparece para ninguém. */
export function GuideStatusControls({ detail, canEdit }) {
    const { texts } = useGuiasOptions();
    const status = useGuideStatus(detail.id);
    const [confirming, setConfirming] = useState(false);
    if (detail.arquivado) {
        return canEdit ? (_jsxs(Button, { type: "button", size: "sm", variant: "outline", disabled: status.isPending, onClick: () => status.mutate({ rev: detail.rev, arquivado: false }), children: [_jsx(ArchiveRestore, { "aria-hidden": true }), "Desarquivar"] })) : null;
    }
    return (_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("label", { className: "flex items-center gap-2 text-sm", title: detail.versaoAtiva == null ? "Publique para ativar" : undefined, children: [_jsx(Switch, { role: "switch", "aria-label": "Ativo", checked: detail.ativo, disabled: !canEdit || detail.versaoAtiva == null || status.isPending, onCheckedChange: (checked) => status.mutate({ rev: detail.rev, ativo: checked }) }), "Ativo", detail.versaoAtiva == null && _jsx("span", { className: "text-xs text-muted-foreground", children: "Publique para ativar" })] }), canEdit && (_jsxs(_Fragment, { children: [_jsxs(Button, { type: "button", size: "sm", variant: "ghost", onClick: () => setConfirming(true), children: [_jsx(Archive, { "aria-hidden": true }), "Arquivar"] }), _jsx(Confirm, { open: confirming, onOpenChange: setConfirming, title: "Arquivar este guia?", description: texts?.archiveDescription ?? "O guia some para todos e a tela fica livre para outro guia. As versões continuam no histórico.", confirmLabel: "Arquivar guia", danger: true, onConfirm: () => {
                            setConfirming(false);
                            status.mutate({ rev: detail.rev, arquivado: true });
                        } })] }))] }));
}
/** Versões publicadas do guia: selo "Vigente", "Ver" e, para quem edita, "Tornar ativa" (auditado). */
export function GuideHistory({ detail, canEdit, onView }) {
    const activate = useActivateGuideVersion(detail.id);
    const [target, setTarget] = useState(null);
    if (!detail.historico.length)
        return _jsx(EmptyState, { icon: FileText, title: "Nenhuma vers\u00E3o publicada", description: "O guia s\u00F3 aparece na tela depois da primeira publica\u00E7\u00E3o." });
    return (_jsxs(_Fragment, { children: [_jsx("ul", { className: "divide-y rounded-md border", "aria-label": "Vers\u00F5es publicadas", children: _jsx(AnimatePresence, { initial: false, children: detail.historico.map((item) => (_jsxs(motion.li, { layout: "position", initial: { opacity: 0 }, animate: { opacity: 1 }, className: "flex flex-wrap items-center justify-between gap-3 px-3 py-2", children: [_jsxs("span", { className: "flex min-w-0 flex-col", children: [_jsxs("span", { className: "flex items-center gap-2 font-medium", children: ["Vers\u00E3o ", item.versao, item.versao === detail.versaoAtiva && _jsx(Badge, { variant: "success", children: "Vigente" }), item.reexibir && _jsx(Badge, { variant: "info", children: "Mostrada de novo" })] }), _jsxs("span", { className: "truncate text-sm text-muted-foreground", children: [formatGuideDateTime(item.publicadoEm), item.publicadoPorNome ? ` · ${item.publicadoPorNome}` : "", item.notas ? ` · ${item.notas}` : ""] })] }), _jsxs("span", { className: "flex shrink-0 gap-2", children: [_jsxs(Button, { type: "button", size: "sm", variant: "ghost", "aria-label": `Ver versão ${item.versao}`, onClick: () => onView(item.versao), children: [_jsx(Eye, { "aria-hidden": true }), "Ver"] }), canEdit && item.versao !== detail.versaoAtiva && (_jsxs(Button, { type: "button", size: "sm", variant: "ghost", "aria-label": `Tornar a versão ${item.versao} ativa`, onClick: () => setTarget(item.versao), children: [_jsx(RotateCcw, { "aria-hidden": true }), "Tornar ativa"] }))] })] }, item.versao))) }) }), _jsx(Confirm, { open: target !== null, onOpenChange: (open) => !open && setTarget(null), title: `Tornar a versão ${target ?? ""} ativa?`, description: "A tela passa a mostrar esta vers\u00E3o na pr\u00F3xima abertura do guia. Nenhuma vers\u00E3o nova \u00E9 criada e quem j\u00E1 viu o guia n\u00E3o o v\u00EA de novo.", confirmLabel: "Tornar ativa", onConfirm: () => {
                    if (target)
                        void activate.mutateAsync({ versao: target, rev: detail.rev }).then(() => setTarget(null), () => undefined);
                } })] }));
}
/** "Ver" uma versão do histórico (somente leitura, pela prévia do app). */
export function GuideVersionModal({ guideId, rota, versao, onClose }) {
    const { ContentPreview } = useGuiasOptions();
    const query = useGuideVersion(guideId, versao);
    return (_jsx(Dialog, { open: versao !== null, onOpenChange: (open) => !open && onClose(), children: _jsxs(DialogContent, { className: "max-w-3xl", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: `Versão ${versao ?? ""}` }), query.data?.notas ? _jsx(DialogDescription, { children: query.data.notas }) : null] }), query.isLoading ? (_jsx(Skeleton, { className: "h-48 w-full" })) : query.isError || !query.data ? (_jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a vers\u00E3o", onRetry: () => void query.refetch() })) : (_jsx(ContentPreview, { rota: rota, content: query.data.conteudo }))] }) }));
}
/** Um guia: situação, aviso de elemento não encontrado, editor (ou leitura), histórico e "Ver" de uma versão. */
export function GuideDetailView({ id, canEdit, onBack }) {
    const { ContentPreview } = useGuiasOptions();
    const query = useGuideDetail(id);
    const [viewing, setViewing] = useState(null);
    const detail = query.data;
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsx("div", { children: _jsxs(Button, { type: "button", size: "sm", variant: "ghost", onClick: onBack, children: [_jsx(ArrowLeft, { "aria-hidden": true }), "Todos os guias"] }) }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsx(motion.div, { children: _jsx(Skeleton, { className: "h-80 w-full" }) }, "loading")) : query.isError || !detail ? (_jsx(motion.div, { children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar o guia", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : (_jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.18 }, className: "flex flex-col gap-4", children: [_jsxs(Card, { children: [_jsxs(CardHeaderWithActions, { actions: _jsx(GuideStatusControls, { detail: detail, canEdit: canEdit }), children: [_jsx(CardTitle, { children: detail.vigente?.conteudo.titulo ?? detail.rascunho?.titulo ?? detail.rotaTitulo }), _jsx(CardDescription, { children: `${detail.rotaTitulo} · ${detail.rota}` })] }), _jsxs(CardContent, { children: [_jsx(AnimatePresence, { initial: false, children: detail.alvosAusentes.length > 0 && (_jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, className: "mb-3 overflow-hidden", children: _jsx(Notice, { title: "Elemento n\u00E3o encontrado na \u00FAltima verifica\u00E7\u00E3o", children: _jsx("ul", { className: "mt-1 list-disc pl-5", children: detail.alvosAusentes.map((item) => (_jsxs("li", { children: [_jsx(TriangleAlert, { className: "mr-1 inline h-3 w-3", "aria-hidden": true }), item.caminho, item.passos.length ? ` (passo ${item.passos.join(", ")})` : "", " \u2014 visto ", item.vezes, " vez(es)"] }, item.alvo))) }) }) }, "ausentes")) }), canEdit && !detail.arquivado ? (_jsx(GuideEditor, { detail: detail }, detail.id)) : detail.vigente || detail.rascunho ? (_jsx(ContentPreview, { rota: detail.rota, content: (detail.vigente?.conteudo ?? detail.rascunho) })) : null] })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Hist\u00F3rico de vers\u00F5es" }), _jsx(CardDescription, { children: "Vers\u00F5es publicadas n\u00E3o mudam. Tornar ativa reativa a vers\u00E3o sem criar outra e n\u00E3o mostra o guia de novo a quem j\u00E1 viu." })] }), _jsx(CardContent, { children: _jsx(GuideHistory, { detail: detail, canEdit: canEdit && !detail.arquivado, onView: setViewing }) })] })] }, `ok-${detail.id}`)) }), detail && _jsx(GuideVersionModal, { guideId: detail.id, rota: detail.rota, versao: viewing, onClose: () => setViewing(null) })] }));
}
