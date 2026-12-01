"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useId, useState } from "react";
import { AlertTriangle, Check, CircleDashed, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "../../../../../react/ui/button.js";
import { Label } from "../../../../../react/ui/label.js";
import { Skeleton } from "../../../../../react/ui/skeleton.js";
import { Textarea } from "../../../../../react/ui/textarea.js";
import { LANDING_AI_REQUEST_MAX } from "../../../editor-contract.js";
import { Attachments } from "./Attachments.js";
import { useLandingAiContext } from "./BlockAiPopover.js";
import { isWorking } from "./useLandingAi.js";
/**
 * Aba "IA" do painel: conversa com o Designer da página. O pedido vira um plano; se algum elemento estiver com outra
 * pessoa, mostra "Aguardando liberação" com "Cancelar"; depois, o andamento por elemento e a revisão: "Aceitar tudo",
 * aceite por elemento (os já gerados pela IA só com aceite individual), "Pedir ajuste" e "Desfazer proposta".
 */
const ITEM_STATUS = {
    pendente: "Na fila",
    gerando: "Gerando…",
    pronto: "Pronto",
    erro: "Erro",
    recusado: "Recusado",
    aplicado: "Aplicado",
    pulado: "Pulado",
    desfeito: "Desfeito",
};
const ACTION = { alterar: "Alterar", criar: "Novo", remover: "Remover" };
function StatusIcon({ status }) {
    if (status === "gerando")
        return _jsx(Loader2, { "aria-hidden": true, className: "size-3.5 animate-spin text-primary motion-reduce:animate-none" });
    if (status === "pronto" || status === "aplicado")
        return _jsx(Check, { "aria-hidden": true, className: "size-3.5 text-primary" });
    if (status === "erro" || status === "recusado")
        return _jsx(AlertTriangle, { "aria-hidden": true, className: "size-3.5 text-destructive" });
    return _jsx(CircleDashed, { "aria-hidden": true, className: "size-3.5 text-muted-foreground" });
}
function Review({ proposal, chosen, onChosen, onAdjust }) {
    const ai = useLandingAiContext();
    const ready = proposal.itens.filter((item) => item.status === "pronto");
    const working = isWorking(proposal);
    const toggle = (blocoId) => {
        const next = new Set(chosen);
        if (next.has(blocoId))
            next.delete(blocoId);
        else
            next.add(blocoId);
        onChosen(next);
    };
    return (_jsxs("section", { className: "flex flex-col gap-2 rounded-md border p-3", "aria-label": "Proposta do Designer da p\u00E1gina", children: [proposal.status === "planejando" && (_jsxs("p", { className: "flex items-center gap-2 text-sm", children: [_jsx(Loader2, { "aria-hidden": true, className: "size-4 animate-spin motion-reduce:animate-none" }), " Planejando as mudan\u00E7as\u2026"] })), proposal.status === "aguardando" && proposal.aguardando.length > 0 && (_jsx("div", { className: "flex flex-col gap-1 rounded-md bg-warning/15 p-2 text-sm", role: "status", children: proposal.aguardando.map((busy) => (_jsxs("p", { children: ["Aguardando libera\u00E7\u00E3o: ", _jsx("strong", { children: busy.nome ?? "Outra pessoa" }), " est\u00E1 editando ", busy.rotulo, "."] }, busy.blocoId))) })), proposal.itens.length > 0 && (_jsx("ul", { className: "flex flex-col gap-1.5", children: proposal.itens.map((item) => (_jsxs("li", { className: "flex items-start gap-2 text-sm", children: [proposal.status === "pronta" && item.status === "pronto" ? (_jsx("input", { type: "checkbox", className: "mt-1 accent-primary", "aria-label": `Aplicar ${item.rotulo}`, checked: chosen.has(item.blocoId), onChange: () => toggle(item.blocoId) })) : (_jsx("span", { className: "mt-1", children: _jsx(StatusIcon, { status: item.status }) })), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsxs("span", { className: "font-medium", children: [ACTION[item.acao], ": "] }), item.rotulo, _jsxs("span", { className: "block text-xs text-muted-foreground", children: [ITEM_STATUS[item.status], item.exigeAceite ? " · gerado antes pela IA: só entra se você marcar" : ""] }), (item.recusa || item.erro) && _jsx("span", { className: "block text-xs text-destructive", children: item.recusa ?? item.erro }), item.alternativa && _jsxs("span", { className: "block text-xs text-muted-foreground", children: ["Sugest\u00E3o: ", item.alternativa] })] })] }, item.blocoId))) })), proposal.movimento && (proposal.movimento.pagina || proposal.movimento.secoes.length > 0) && (_jsxs("p", { className: "text-sm", "data-testid": "landing-ai-motion", children: [_jsx("span", { className: "font-medium", children: "Movimento: " }), [proposal.movimento.pagina ? "animações da página" : null, ...proposal.movimento.secoes.map((entry) => `seção ${entry.rotulo}`)].filter(Boolean).join(", "), _jsx("span", { className: "block text-xs text-muted-foreground", children: "Entra junto ao aplicar a proposta." })] })), proposal.avisos.length > 0 && (_jsx("ul", { className: "flex flex-col gap-1 text-xs text-warning", children: proposal.avisos.map((aviso) => (_jsx("li", { children: aviso }, aviso))) })), _jsxs("div", { className: "flex flex-wrap gap-2 pt-1", children: [working && (_jsxs(Button, { type: "button", size: "sm", variant: "outline", disabled: ai.busy, onClick: () => void ai.discard(proposal.id, "cancelada"), children: [_jsx(X, { "aria-hidden": true }), " Cancelar"] })), proposal.status === "pronta" && ready.length === 0 && proposal.movimento && (_jsxs(Button, { type: "button", size: "sm", disabled: ai.busy, onClick: () => void ai.apply(proposal.id, null), children: [_jsx(Check, { "aria-hidden": true }), " Aplicar movimento"] })), proposal.status === "pronta" && ready.length > 0 && (_jsxs(_Fragment, { children: [_jsxs(Button, { type: "button", size: "sm", disabled: ai.busy, onClick: () => void ai.apply(proposal.id, null), children: [_jsx(Check, { "aria-hidden": true }), " Aceitar tudo"] }), _jsxs(Button, { type: "button", size: "sm", variant: "outline", disabled: ai.busy || chosen.size === 0, onClick: () => void ai.apply(proposal.id, [...chosen]), children: ["Aplicar marcados (", chosen.size, ")"] })] })), proposal.status === "pronta" && (_jsxs(_Fragment, { children: [_jsx(Button, { type: "button", size: "sm", variant: "outline", disabled: ai.busy, onClick: onAdjust, children: "Pedir ajuste" }), _jsx(Button, { type: "button", size: "sm", variant: "ghost", disabled: ai.busy, onClick: () => void ai.discard(proposal.id), children: "Descartar" })] })), proposal.status === "aplicada" && (_jsxs(Button, { type: "button", size: "sm", variant: "outline", disabled: ai.busy, onClick: () => void ai.undo(proposal.id), children: [_jsx(RotateCcw, { "aria-hidden": true }), " Desfazer proposta"] }))] })] }));
}
export function PageDesignerPanel({ chosen, onChosen }) {
    const ai = useLandingAiContext();
    const id = useId();
    const [pedido, setPedido] = useState("");
    const [anexos, setAnexos] = useState([]);
    if (!ai || ai.isLoading)
        return _jsx(Skeleton, { className: "h-48 w-full" });
    if (ai.isError || !ai.data)
        return (_jsxs("div", { className: "flex flex-col items-start gap-2 text-sm", children: [_jsx("p", { children: "N\u00E3o foi poss\u00EDvel carregar os agentes." }), _jsx(Button, { type: "button", size: "sm", variant: "outline", onClick: () => void ai.refetch(), children: "Tentar novamente" })] }));
    const proposal = ai.pageProposal;
    const blocked = !ai.data.pagina.disponivel ? ai.data.pagina.motivo : !ai.data.bloco.disponivel ? ai.data.bloco.motivo : proposal && isWorking(proposal) ? "Aguarde o pedido atual terminar (ou cancele)." : null;
    const submit = async () => {
        if (pedido.trim().length < 3)
            return;
        if (proposal?.status === "pronta")
            await ai.discard(proposal.id);
        const result = await ai.requestPage(pedido.trim(), anexos.map((file) => file.id));
        if (result) {
            setPedido("");
            setAnexos([]);
        }
    };
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsx("p", { className: "text-sm text-muted-foreground", children: "Converse sobre a p\u00E1gina inteira. O Designer da p\u00E1gina planeja e cada elemento \u00E9 desenhado pelo Designer de bloco; nada entra no rascunho sem voc\u00EA aceitar." }), ai.data.conversa.length > 0 && (_jsx("ol", { className: "flex flex-col gap-2", "aria-label": "Conversa com o Designer da p\u00E1gina", children: ai.data.conversa.slice(-12).map((message, index) => (_jsx("li", { className: `max-w-[90%] rounded-lg px-3 py-2 text-sm ${message.papel === "pessoa" ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"}`, children: message.texto }, `${message.em}-${index}`))) })), proposal && (_jsx(Review, { proposal: proposal, chosen: chosen, onChosen: onChosen, onAdjust: () => {
                    setPedido(`Ajuste na proposta: `);
                    document.getElementById(id)?.focus();
                } })), _jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsxs(Label, { htmlFor: id, className: "flex items-center gap-1.5", children: [_jsx(Sparkles, { "aria-hidden": true, className: "size-4 text-primary" }), " Descreva o que deve mudar"] }), _jsx(Textarea, { id: id, rows: 4, value: pedido, maxLength: LANDING_AI_REQUEST_MAX, disabled: Boolean(blocked), "aria-describedby": `${id}-info`, onChange: (event) => setPedido(event.target.value) }), _jsx("p", { id: `${id}-info`, className: `text-xs ${blocked ? "text-destructive" : "text-muted-foreground"}`, children: blocked ?? "Ex.: deixe a página mais acolhedora para gestores de RH." })] }), _jsx(Attachments, { value: anexos, onChange: setAnexos, disabled: Boolean(blocked) }), _jsxs(Button, { type: "button", disabled: Boolean(blocked) || ai.busy || pedido.trim().length < 3, onClick: () => void submit(), children: [ai.busy ? _jsx(Loader2, { "aria-hidden": true, className: "animate-spin motion-reduce:animate-none" }) : _jsx(Sparkles, { "aria-hidden": true }), "Enviar"] })] }));
}
