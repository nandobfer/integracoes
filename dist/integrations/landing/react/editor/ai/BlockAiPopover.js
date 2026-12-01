"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useContext, useId, useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import { Button } from "../../../../../react/ui/button.js";
import { Label } from "../../../../../react/ui/label.js";
import { Popover, PopoverAnchor, PopoverContent } from "../../../../../react/ui/popover.js";
import { Textarea } from "../../../../../react/ui/textarea.js";
import { blockLabel } from "../../../document/rules.js";
import { LANDING_AI_REQUEST_MAX } from "../../../editor-contract.js";
import { useLandingEditor } from "../controller.js";
import { Attachments } from "./Attachments.js";
import { isWorking } from "./useLandingAi.js";
/** Estado dos agentes compartilhado pelo editor (um só `useLandingAi` por tela). */
export const LandingAiContext = createContext(null);
export const useLandingAiContext = () => useContext(LandingAiContext);
/**
 * "Pedir para a IA alterar este elemento": popover com o nome do elemento, "Descreva o que deve mudar", anexos e
 * "Gerar". A IA trava o elemento enquanto trabalha; a proposta aparece na prévia com "Aplicar" e "Descartar".
 */
export function BlockAiPopover({ target, onClose }) {
    const editor = useLandingEditor();
    const ai = useLandingAiContext();
    const id = useId();
    const [pedido, setPedido] = useState("");
    const [anexos, setAnexos] = useState([]);
    const [error, setError] = useState(null);
    // Novo alvo com pedido ("Tentar de novo"): o campo abre preenchido.
    const [seen, setSeen] = useState(target);
    if (target !== seen) {
        setSeen(target);
        if (target?.pedido)
            setPedido(target.pedido);
    }
    const availability = ai?.data?.bloco;
    const blocked = !availability?.disponivel ? (availability?.motivo ?? "Carregando os agentes…") : ai?.blockProposal && isWorking(ai.blockProposal) ? "A IA já está trabalhando em outro pedido seu. Aguarde ou descarte." : null;
    const close = () => {
        setPedido("");
        setAnexos([]);
        setError(null);
        onClose();
    };
    const submit = async () => {
        if (!target || !ai)
            return;
        if (pedido.trim().length < 3) {
            setError("Descreva o que deve mudar.");
            return;
        }
        const result = await ai.requestBlock(target.blockId, pedido.trim(), anexos.map((file) => file.id));
        if (result)
            close();
    };
    return (_jsxs(Popover, { open: target !== null, onOpenChange: (open) => !open && close(), children: [_jsx(PopoverAnchor, { asChild: true, children: _jsx("span", { "aria-hidden": true, className: "pointer-events-none fixed size-px", style: { left: target?.point.x ?? 0, top: target?.point.y ?? 0 } }) }), _jsx(PopoverContent, { className: "w-96 max-w-[calc(100vw-2rem)]", align: "start", onOpenAutoFocus: (event) => event.preventDefault(), children: _jsxs("div", { className: "flex flex-col gap-3", children: [_jsxs("div", { className: "flex items-start justify-between gap-2", children: [_jsxs("div", { children: [_jsxs("p", { className: "flex items-center gap-1.5 text-sm font-semibold", children: [_jsx(Sparkles, { "aria-hidden": true, className: "size-4 text-primary" }), "Pedir para a IA"] }), _jsx("p", { className: "text-xs text-muted-foreground", children: target ? blockLabel(editor.model, editor.doc, target.blockId) : "" })] }), _jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "size-7", "aria-label": "Fechar", onClick: close, children: _jsx(X, { "aria-hidden": true }) })] }), _jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: id, children: "Descreva o que deve mudar" }), _jsx(Textarea, { id: id, autoFocus: true, rows: 4, value: pedido, maxLength: LANDING_AI_REQUEST_MAX, disabled: Boolean(blocked) || ai?.busy, "aria-invalid": Boolean(error), "aria-describedby": `${id}-info`, onChange: (event) => {
                                        setPedido(event.target.value);
                                        setError(null);
                                    }, onKeyDown: (event) => {
                                        if (event.key === "Enter" && (event.metaKey || event.ctrlKey))
                                            void submit();
                                    } }), _jsx("p", { id: `${id}-info`, className: `text-xs ${error || blocked ? "text-destructive" : "text-muted-foreground"}`, children: error ?? blocked ?? "Ex.: deixe o título mais curto e acolhedor. Ctrl+Enter gera." })] }), _jsx(Attachments, { value: anexos, onChange: setAnexos, disabled: Boolean(blocked) }), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: close, children: "Cancelar" }), _jsxs(Button, { type: "button", size: "sm", disabled: Boolean(blocked) || ai?.busy, onClick: () => void submit(), children: [ai?.busy ? _jsx(Loader2, { "aria-hidden": true, className: "animate-spin motion-reduce:animate-none" }) : _jsx(Sparkles, { "aria-hidden": true }), "Gerar"] })] })] }) })] }));
}
