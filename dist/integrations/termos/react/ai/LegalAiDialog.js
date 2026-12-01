"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bot, CheckCircle2, Loader2, Sparkles, User } from "lucide-react";
import { ErrorState } from "../../../../react/feedback/ErrorState.js";
import { apiErrorMessage } from "../../../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../../react/ui/alert-dialog.js";
import { Button } from "../../../../react/ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../react/ui/dialog.js";
import { Skeleton } from "../../../../react/ui/skeleton.js";
import { LEGAL_AI_AGENT, LEGAL_AI_MAX_QUESTIONS } from "../../index.js";
import { LegalAiProposalReview } from "./LegalAiProposalReview.js";
import { LegalAiQuestion } from "./LegalAiQuestion.js";
import { useLegalAiActions, useLegalAiRealtime, useLegalAiState } from "./useLegalAi.js";
/**
 * Conversa com o Redator de termos ("Construir com IA"): a entrevista (uma pergunta por vez, "Não sei" em toda
 * pergunta), a espera com "Cancelar", o erro com "Tentar de novo" e a revisão da proposta (comparação, pendências,
 * publicar e descartar). O agente nunca publica: publicar é sempre o clique de quem conversa, com confirmação.
 */
function MessageLine({ message }) {
    if (message.tipo === "pergunta" && message.pergunta)
        return (_jsxs("li", { className: "flex gap-2 text-sm", children: [_jsx(Bot, { className: "mt-0.5 size-4 shrink-0 text-muted-foreground", "aria-hidden": true }), _jsx("span", { className: "text-foreground", children: message.pergunta.pergunta })] }));
    if (message.tipo === "resposta" && message.resposta)
        return (_jsxs("li", { className: "flex gap-2 text-sm", children: [_jsx(User, { className: "mt-0.5 size-4 shrink-0 text-muted-foreground", "aria-hidden": true }), message.resposta.naoSei ? (_jsx("span", { className: "rounded-sm bg-warning/15 px-1.5 text-xs font-medium leading-5 text-warning", children: "N\u00E3o sei" })) : (_jsx("span", { className: "text-foreground", children: [message.resposta.rotulos.join(", "), message.resposta.texto].filter(Boolean).join(" — ") }))] }));
    if (message.tipo === "comentario" || message.tipo === "proposta")
        return (_jsxs("li", { className: "flex gap-2 text-sm text-muted-foreground", children: [_jsx(Bot, { className: "mt-0.5 size-4 shrink-0", "aria-hidden": true }), _jsx("span", { children: message.tipo === "proposta" ? `Proposta: ${message.texto ?? ""}` : message.texto })] }));
    if (message.tipo === "ajuste")
        return (_jsxs("li", { className: "flex gap-2 text-sm", children: [_jsx(User, { className: "mt-0.5 size-4 shrink-0 text-muted-foreground", "aria-hidden": true }), _jsx("span", { className: "text-foreground", children: message.texto })] }));
    return (_jsx("li", { className: "text-xs text-destructive", role: "note", children: message.texto }));
}
function Transcript({ session }) {
    const shown = session.mensagens.filter((message) => !(message.tipo === "pergunta" && message.pergunta?.id === session.perguntaPendente?.id));
    if (!shown.length)
        return null;
    return (_jsxs("details", { className: "group rounded-md border bg-muted/20 p-3", open: session.status !== "proposta", children: [_jsx("summary", { className: "cursor-pointer text-sm font-medium text-foreground", children: `Conversa (${session.perguntasFeitas} de ${LEGAL_AI_MAX_QUESTIONS} perguntas)` }), _jsx("ol", { className: "mt-3 flex max-h-[28vh] flex-col gap-2 overflow-y-auto", "aria-label": "Mensagens da conversa", children: shown.map((message) => (_jsx(MessageLine, { message: message }, message.id))) })] }));
}
export function LegalAiDialog({ open, onOpenChange, vigente, readOnlyReason = null }) {
    const query = useLegalAiState(open);
    useLegalAiRealtime(open);
    const session = query.data?.sessao ?? null;
    const { action, publish } = useLegalAiActions(session?.id ?? null);
    const [published, setPublished] = useState(null);
    const [confirmDiscard, setConfirmDiscard] = useState(false);
    const reduce = useReducedMotion();
    const fade = reduce ? { initial: false, animate: { opacity: 1 }, exit: { opacity: 1 }, transition: { duration: 0 } } : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.18 } };
    useEffect(() => {
        if (!open)
            setPublished(null);
    }, [open]);
    const busy = action.isPending;
    const step = published !== null ? "publicada" : query.isLoading ? "carregando" : query.isError || !query.data ? "falha" : !session ? "vazio" : session.status;
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { className: "flex max-h-[90vh] w-[calc(100vw-2rem)] max-w-6xl flex-col gap-4 overflow-hidden", children: [_jsxs(DialogHeader, { children: [_jsxs(DialogTitle, { className: "flex items-center gap-2", children: [_jsx(Sparkles, { className: "size-4 text-primary", "aria-hidden": true }), "Construir com IA"] }), _jsx(DialogDescription, { children: `${LEGAL_AI_AGENT.label}: entrevista sobre o site e proposta dos termos de uso e da política de privacidade. Nada é publicado sem a sua confirmação.` })] }), _jsxs("div", { className: "-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 pb-1", children: [session && step !== "publicada" && _jsx(Transcript, { session: session }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsxs(motion.div, { ...fade, className: "flex flex-col gap-4", children: [step === "carregando" && _jsx(Skeleton, { className: "h-64 w-full" }), step === "falha" && _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a conversa", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }), step === "publicada" && (_jsxs("div", { className: "flex flex-col items-start gap-3 rounded-md border p-4", role: "status", children: [_jsxs("p", { className: "flex items-center gap-2 text-sm font-medium text-foreground", children: [_jsx(CheckCircle2, { className: "size-4 text-success", "aria-hidden": true }), `Versão ${published} publicada. Ela aparece no histórico como vigente.`] }), _jsx(Button, { type: "button", variant: "outline", onClick: () => onOpenChange(false), children: "Fechar" })] })), step === "vazio" && query.data && (_jsxs("div", { className: "flex flex-col items-start gap-3 rounded-md border p-4", children: [_jsx("p", { className: "text-sm text-foreground", children: "O agente l\u00EA a vers\u00E3o vigente e faz uma pergunta por vez sobre o site: o que ele faz, que dados coleta, cookies, compartilhamento, reten\u00E7\u00E3o, encarregado, contato e foro. Quando voc\u00EA n\u00E3o souber, escolha \u201CN\u00E3o sei\u201D: vira uma pend\u00EAncia, sem nada inventado." }), !query.data.disponivel && (_jsx("p", { id: "legal-ai-indisponivel", className: "text-sm text-warning", children: query.data.motivo })), _jsx(Button, { type: "button", disabled: !query.data.disponivel || busy, "aria-describedby": query.data.disponivel ? undefined : "legal-ai-indisponivel", onClick: () => action.mutate({ kind: "comecar" }), children: "Come\u00E7ar entrevista" })] })), step === "pensando" && session && (_jsxs("div", { className: "flex flex-col gap-3 rounded-md border p-4", role: "status", "aria-live": "polite", children: [_jsxs("p", { className: "flex items-center gap-2 text-sm text-foreground", children: [_jsx(Loader2, { className: "size-4 animate-spin motion-reduce:animate-none", "aria-hidden": true }), session.proposta ? "O agente está preparando a proposta atualizada…" : "O agente está preparando a próxima pergunta…"] }), _jsx(Skeleton, { className: "h-24 w-full" }), _jsx("div", { children: _jsx(Button, { type: "button", variant: "outline", disabled: busy, onClick: () => action.mutate({ kind: "cancelar" }), children: "Cancelar" }) })] })), step === "aguardando" && session?.perguntaPendente && (_jsx("div", { className: "rounded-md border p-4", children: _jsx(LegalAiQuestion, { question: session.perguntaPendente, busy: busy, onSubmit: (answer) => action.mutate({ kind: "responder", perguntaId: session.perguntaPendente.id, ...answer }) }) })), step === "erro" && session && (_jsxs("div", { className: "flex flex-col items-start gap-3 rounded-md border border-destructive/40 p-4", role: "alert", children: [_jsx("p", { className: "text-sm text-destructive", children: session.erro ?? "Algo deu errado." }), _jsx(Button, { type: "button", disabled: busy || !query.data?.disponivel, onClick: () => action.mutate({ kind: "tentar-de-novo" }), children: "Tentar de novo" }), !query.data?.disponivel && _jsx("p", { className: "text-xs text-warning", children: query.data?.motivo })] })), step === "proposta" && session?.proposta && (_jsx(LegalAiProposalReview, { session: session, vigente: vigente, readOnlyReason: readOnlyReason, busy: busy, publishing: publish.isPending, onAnswerPendencies: (respostas) => action.mutate({ kind: "pendencias", respostas }), onAdjust: (pedido) => action.mutate({ kind: "ajuste", pedido }), onDiscard: () => action.mutate({ kind: "descartar" }), onPublish: (notas) => void publish
                                            .mutateAsync({ revisao: session.revisao, notas })
                                            .then(({ versao }) => setPublished(versao))
                                            .catch(() => undefined) }))] }, `${step}-${session?.perguntaPendente?.id ?? ""}-${session?.revisao ?? 0}`) })] }), session && step !== "proposta" && step !== "publicada" && (_jsx("div", { className: "flex justify-end border-t pt-3", children: _jsx(Button, { type: "button", variant: "ghost", size: "sm", disabled: busy, onClick: () => setConfirmDiscard(true), children: "Descartar conversa" }) })), _jsx(AlertDialog, { open: confirmDiscard, onOpenChange: setConfirmDiscard, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Descartar a conversa?" }), _jsx(AlertDialogDescription, { children: "As respostas dadas at\u00E9 aqui saem desta conversa. Nenhuma vers\u00E3o \u00E9 publicada." })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Voltar" }), _jsx(AlertDialogAction, { onClick: () => action.mutate({ kind: "descartar" }), children: "Descartar" })] })] }) })] }) }));
}
