"use client";
import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useId, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../../react/ui/alert-dialog.js";
import { Button } from "../../../../react/ui/button.js";
import { Input } from "../../../../react/ui/input.js";
import { Label } from "../../../../react/ui/label.js";
import { OptionTabs } from "../../../../react/ui/option-tabs.js";
import { Textarea } from "../../../../react/ui/textarea.js";
import { LEGAL_AI_DONT_KNOW_ID, LEGAL_AI_REQUEST_MAX, LEGAL_AI_TOPIC_LABELS, LEGAL_NOTES_MAX } from "../../index.js";
import { MarkdownText } from "../markdown.js";
import { LegalAiQuestion } from "./LegalAiQuestion.js";
const notesFrom = (resumo) => resumo.join("; ").slice(0, LEGAL_NOTES_MAX);
function originQuestion(session, pending) {
    if (pending.origem !== "nao-sei" || !pending.perguntaId)
        return null;
    return session.mensagens.find((message) => message.pergunta?.id === pending.perguntaId)?.pergunta ?? null;
}
function answerLabel(question, answer) {
    if (answer.opcoes.includes(LEGAL_AI_DONT_KNOW_ID))
        return "Não sei (continua pendente)";
    const labels = question ? answer.opcoes.map((id) => question.opcoes.find((option) => option.id === id)?.rotulo ?? id) : [];
    return [labels.join(", "), answer.texto].filter(Boolean).join(" — ");
}
function PendingItem({ session, pending, answer, busy, onAnswer }) {
    const ids = useId();
    const [open, setOpen] = useState(false);
    const [texto, setTexto] = useState("");
    const question = originQuestion(session, pending);
    return (_jsxs("li", { className: "flex flex-col gap-2 rounded-md border border-warning/40 bg-warning/5 p-3", children: [_jsxs("div", { className: "flex flex-wrap items-start justify-between gap-2", children: [_jsxs("span", { className: "flex min-w-0 flex-col gap-0.5", children: [_jsxs("span", { className: "text-xs font-medium text-muted-foreground", children: [LEGAL_AI_TOPIC_LABELS[pending.tema], " \u00B7 ", pending.origem === "nao-sei" ? "respondido com \"Não sei\"" : "apontada pelo agente"] }), _jsx("span", { className: "text-sm text-foreground", children: pending.descricao }), answer && _jsxs("span", { className: "text-xs text-foreground", children: ["Resposta pronta: ", answerLabel(question, answer)] })] }), !open && (_jsx(Button, { type: "button", size: "sm", variant: "outline", disabled: busy, "aria-label": `Responder: ${pending.descricao}`, onClick: () => setOpen(true), children: answer ? "Editar resposta" : "Responder" }))] }), open &&
                (question ? (_jsx(LegalAiQuestion, { question: question, busy: busy, submitLabel: "Guardar resposta", onSubmit: (value) => {
                        onAnswer(value);
                        setOpen(false);
                    } })) : (_jsxs("div", { className: "flex flex-col gap-2", children: [_jsx(Label, { htmlFor: `${ids}-texto`, children: "Sua resposta" }), _jsx(Textarea, { id: `${ids}-texto`, rows: 3, maxLength: 2000, value: texto, onChange: (event) => setTexto(event.target.value), autoFocus: true }), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { type: "button", size: "sm", variant: "ghost", onClick: () => setOpen(false), children: "Cancelar" }), _jsx(Button, { type: "button", size: "sm", disabled: !texto.trim(), onClick: () => {
                                        onAnswer({ opcoes: [], texto: texto.trim() });
                                        setOpen(false);
                                    }, children: "Guardar resposta" })] })] })))] }));
}
export function LegalAiProposalReview({ session, vigente, readOnlyReason = null, busy = false, publishing = false, onAnswerPendencies, onAdjust, onDiscard, onPublish }) {
    const ids = useId();
    const proposta = session.proposta;
    const [doc, setDoc] = useState("termos");
    const [notas, setNotas] = useState(() => notesFrom(proposta.resumo));
    const [pedido, setPedido] = useState("");
    const [answers, setAnswers] = useState({});
    const [confirmPublish, setConfirmPublish] = useState(false);
    const [confirmDiscard, setConfirmDiscard] = useState(false);
    const ready = useMemo(() => Object.entries(answers), [answers]);
    const publishBlock = readOnlyReason ?? proposta.motivo;
    const reasonId = `${ids}-motivo-publicar`;
    const working = busy || publishing;
    return (_jsxs("div", { className: "flex flex-col gap-5", children: [_jsxs("section", { "aria-labelledby": `${ids}-resumo`, className: "flex flex-col gap-2", children: [_jsx("h3", { id: `${ids}-resumo`, className: "text-sm font-semibold text-foreground", children: "Resumo das mudan\u00E7as" }), _jsx("ul", { className: "list-disc space-y-1 pl-5 text-sm text-foreground", children: proposta.resumo.map((item, index) => (_jsx("li", { children: item }, index))) })] }), proposta.pendencias.length > 0 ? (_jsxs("section", { "aria-labelledby": `${ids}-pendencias`, className: "flex flex-col gap-2", children: [_jsxs("h3", { id: `${ids}-pendencias`, className: "flex items-center gap-2 text-sm font-semibold text-warning", children: [_jsx(AlertTriangle, { className: "size-4", "aria-hidden": true }), proposta.pendencias.length === 1 ? "1 pendência" : `${proposta.pendencias.length} pendências`] }), _jsx("p", { className: "text-sm text-muted-foreground", children: "O agente n\u00E3o inventa o que ningu\u00E9m soube responder. Responda cada pend\u00EAncia e atualize a proposta para poder publicar." }), _jsx("ul", { className: "flex flex-col gap-2", children: proposta.pendencias.map((pending) => (_jsx(PendingItem, { session: session, pending: pending, answer: answers[pending.id], busy: working, onAnswer: (value) => setAnswers((current) => {
                                const next = { ...current };
                                if (value)
                                    next[pending.id] = value;
                                else
                                    delete next[pending.id];
                                return next;
                            }) }, pending.id))) }), _jsx("div", { className: "flex justify-end", children: _jsx(Button, { type: "button", disabled: !ready.length || working, onClick: () => onAnswerPendencies(ready.map(([pendenciaId, value]) => ({ pendenciaId, opcoes: value.opcoes, texto: value.texto }))), children: ready.length ? `Atualizar proposta (${ready.length} ${ready.length === 1 ? "resposta" : "respostas"})` : "Atualizar proposta" }) })] })) : (_jsxs("p", { className: "flex items-center gap-2 text-sm text-muted-foreground", children: [_jsx(CheckCircle2, { className: "size-4 text-success", "aria-hidden": true }), "Nenhuma pend\u00EAncia."] })), _jsxs("section", { "aria-labelledby": `${ids}-comparacao`, className: "flex flex-col gap-3", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [_jsx("h3", { id: `${ids}-comparacao`, className: "text-sm font-semibold text-foreground", children: "Compara\u00E7\u00E3o com a vers\u00E3o vigente" }), _jsx(OptionTabs, { "aria-label": "Documento comparado", options: [{ value: "termos", label: "Termos de uso" }, { value: "privacidade", label: "Política de privacidade" }], value: doc, onChange: setDoc })] }), _jsxs("div", { className: "grid gap-3 lg:grid-cols-2", children: [_jsxs("div", { className: "flex min-w-0 flex-col gap-1.5", role: "region", "aria-label": vigente ? `Vigente (v${vigente.versao})` : "Vigente", children: [_jsx("span", { className: "text-xs font-medium text-muted-foreground", children: vigente ? `Vigente (v${vigente.versao})` : "Vigente: nenhuma versão publicada" }), _jsx("div", { className: "max-h-[40vh] overflow-y-auto rounded-md border bg-muted/30 p-4", children: vigente ? _jsx(MarkdownText, { children: doc === "termos" ? vigente.termosDeUso : vigente.politicaPrivacidade }) : _jsx("p", { className: "text-sm text-muted-foreground", children: "Sem texto vigente." }) })] }), _jsxs("div", { className: "flex min-w-0 flex-col gap-1.5", role: "region", "aria-label": "Proposta", children: [_jsx("span", { className: "text-xs font-medium text-muted-foreground", children: "Proposta" }), _jsx("div", { className: "max-h-[40vh] overflow-y-auto rounded-md border border-primary/40 bg-card p-4", children: _jsx(MarkdownText, { children: doc === "termos" ? proposta.termosDeUso : proposta.politicaPrivacidade }) })] })] })] }), _jsxs("section", { className: "flex flex-col gap-2", "aria-label": "Pedir ajuste", children: [_jsx(Label, { htmlFor: `${ids}-ajuste`, children: "Pedir ajuste ao agente" }), _jsx(Textarea, { id: `${ids}-ajuste`, rows: 2, maxLength: LEGAL_AI_REQUEST_MAX, placeholder: "Ex.: deixe a se\u00E7\u00E3o de cookies mais curta.", value: pedido, disabled: working, onChange: (event) => setPedido(event.target.value) }), _jsx("div", { className: "flex justify-end", children: _jsx(Button, { type: "button", variant: "outline", disabled: pedido.trim().length < 3 || working, onClick: () => {
                                onAdjust(pedido.trim());
                                setPedido("");
                            }, children: "Pedir ajuste" }) })] }), _jsxs("div", { className: "flex flex-col gap-2 border-t pt-4", children: [_jsx(Label, { htmlFor: `${ids}-notas`, children: "Resumo das mudan\u00E7as no hist\u00F3rico (opcional)" }), _jsx(Input, { id: `${ids}-notas`, maxLength: LEGAL_NOTES_MAX, value: notas, disabled: working, onChange: (event) => setNotas(event.target.value) }), _jsxs("div", { className: "flex flex-wrap items-center justify-end gap-3 pt-2", children: [publishBlock && (_jsx("p", { id: reasonId, className: "text-sm text-warning", children: publishBlock })), _jsx(Button, { type: "button", variant: "outline", disabled: working, onClick: () => setConfirmDiscard(true), children: "Descartar" }), _jsx(Button, { type: "button", disabled: Boolean(publishBlock) || working, "aria-describedby": publishBlock ? reasonId : undefined, onClick: () => setConfirmPublish(true), children: publishing ? "Publicando…" : "Publicar nova versão" })] })] }), _jsx(AlertDialog, { open: confirmPublish, onOpenChange: setConfirmPublish, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Publicar nova vers\u00E3o?" }), _jsx(AlertDialogDescription, { children: `Todos os usuários, inclusive você, precisarão aceitar a versão ${(vigente?.versao ?? 0) + 1} no próximo acesso. Versões publicadas não podem ser editadas.` })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { onClick: () => onPublish(notas.trim()), children: "Publicar" })] })] }) }), _jsx(AlertDialog, { open: confirmDiscard, onOpenChange: setConfirmDiscard, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Descartar a proposta?" }), _jsx(AlertDialogDescription, { children: "A conversa e a proposta saem daqui. Nenhuma vers\u00E3o \u00E9 publicada." })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Voltar" }), _jsx(AlertDialogAction, { onClick: onDiscard, children: "Descartar" })] })] }) })] }));
}
