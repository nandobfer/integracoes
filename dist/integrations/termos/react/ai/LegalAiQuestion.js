"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "../../../../react/lib/utils.js";
import { Button } from "../../../../react/ui/button.js";
import { Label } from "../../../../react/ui/label.js";
import { Textarea } from "../../../../react/ui/textarea.js";
import { LEGAL_AI_ANSWER_TEXT_MAX, LEGAL_AI_DONT_KNOW_ID, LEGAL_AI_TOPIC_LABELS } from "../../index.js";
/** Por que ainda não dá para responder (`null` = pode). Espelha a validação do servidor. */
export function legalAiAnswerBlock(question, answer) {
    const dontKnow = answer.opcoes.includes(LEGAL_AI_DONT_KNOW_ID);
    const texto = answer.texto.trim();
    if (dontKnow)
        return null;
    if (question.tipo === "texto")
        return texto ? null : "Escreva a resposta ou escolha \"Não sei\".";
    if (question.tipo === "unica" && !answer.opcoes.length && !texto)
        return "Escolha uma opção ou \"Não sei\".";
    if (question.tipo === "multipla" && !answer.opcoes.length && !texto)
        return "Escolha pelo menos uma opção ou \"Não sei\".";
    return null;
}
const optionCard = "flex cursor-pointer items-start gap-3 rounded-md border bg-card p-3 text-sm transition-colors hover:bg-accent/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring motion-reduce:transition-none";
export function LegalAiQuestion({ question, busy = false, submitLabel = "Responder", onSubmit, autoFocus = true }) {
    const ids = useId();
    const [opcoes, setOpcoes] = useState([]);
    const [texto, setTexto] = useState("");
    const firstRef = useRef(null);
    const textRef = useRef(null);
    useEffect(() => {
        setOpcoes([]);
        setTexto("");
        if (!autoFocus)
            return;
        if (question.tipo === "texto")
            textRef.current?.focus();
        else
            firstRef.current?.focus();
    }, [question.id, question.tipo, autoFocus]);
    const dontKnow = opcoes.includes(LEGAL_AI_DONT_KNOW_ID);
    const choices = question.opcoes.filter((option) => option.id !== LEGAL_AI_DONT_KNOW_ID);
    const dontKnowOption = question.opcoes.find((option) => option.id === LEGAL_AI_DONT_KNOW_ID);
    const block = legalAiAnswerBlock(question, { opcoes, texto });
    const multiple = question.tipo === "multipla";
    const toggle = (id, checked) => {
        if (id === LEGAL_AI_DONT_KNOW_ID) {
            setOpcoes(checked ? [LEGAL_AI_DONT_KNOW_ID] : []);
            if (checked)
                setTexto("");
            return;
        }
        setOpcoes((current) => {
            const others = current.filter((value) => value !== LEGAL_AI_DONT_KNOW_ID);
            if (!multiple)
                return checked ? [id] : [];
            return checked ? [...others, id] : others.filter((value) => value !== id);
        });
    };
    const submit = () => {
        if (block || busy)
            return;
        onSubmit({ opcoes, texto: dontKnow ? "" : texto.trim() });
    };
    const onKeyDown = (event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            submit();
        }
    };
    const reasonId = `${ids}-motivo`;
    return (_jsxs("fieldset", { className: "flex flex-col gap-3", onKeyDown: onKeyDown, disabled: busy, "aria-describedby": question.contexto ? `${ids}-contexto` : undefined, children: [_jsxs("legend", { className: "flex flex-col gap-1", children: [_jsx("span", { className: "text-xs font-medium uppercase tracking-wide text-muted-foreground", children: LEGAL_AI_TOPIC_LABELS[question.tema] }), _jsx("span", { className: "text-base font-semibold text-foreground", children: question.pergunta })] }), question.contexto && (_jsx("p", { id: `${ids}-contexto`, className: "text-sm text-muted-foreground", children: question.contexto })), choices.length > 0 && (_jsx("div", { className: "flex flex-col gap-2", role: "presentation", children: choices.map((option, index) => (_jsxs("label", { className: optionCard, children: [_jsx("input", { ref: index === 0 ? firstRef : undefined, type: multiple ? "checkbox" : "radio", name: `${ids}-opcao`, value: option.id, checked: opcoes.includes(option.id), onChange: (event) => toggle(option.id, event.target.checked), className: "mt-0.5 size-4 shrink-0 accent-primary" }), _jsxs("span", { className: "flex flex-col gap-0.5", children: [_jsx("span", { className: "font-medium text-foreground", children: option.rotulo }), option.descricao && _jsx("span", { className: "text-xs text-muted-foreground", children: option.descricao })] })] }, option.id))) })), question.textoLivre.permitido && (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: `${ids}-texto`, children: question.tipo === "texto" ? (question.textoLivre.rotulo ?? "Sua resposta") : (question.textoLivre.rotulo ?? "Outro (descreva)") }), _jsx(Textarea, { ref: textRef, id: `${ids}-texto`, rows: 3, maxLength: LEGAL_AI_ANSWER_TEXT_MAX, value: texto, disabled: dontKnow || busy, onChange: (event) => {
                            setTexto(event.target.value);
                            if (event.target.value && dontKnow)
                                setOpcoes([]);
                        } })] })), dontKnowOption && (_jsxs("label", { className: cn(optionCard, "border-dashed has-[:checked]:border-warning has-[:checked]:bg-warning/10"), children: [_jsx("input", { type: "checkbox", name: `${ids}-nao-sei`, value: dontKnowOption.id, checked: dontKnow, onChange: (event) => toggle(dontKnowOption.id, event.target.checked), className: "mt-0.5 size-4 shrink-0 accent-primary" }), _jsxs("span", { className: "flex flex-col gap-0.5", children: [_jsx("span", { className: "font-medium text-foreground", children: dontKnowOption.rotulo }), dontKnowOption.descricao && _jsx("span", { className: "text-xs text-muted-foreground", children: dontKnowOption.descricao })] })] })), _jsxs("div", { className: "flex flex-wrap items-center justify-end gap-3", children: [block && (_jsx("p", { id: reasonId, className: "text-xs text-muted-foreground", children: block })), _jsx(Button, { type: "button", disabled: Boolean(block) || busy, "aria-describedby": block ? reasonId : undefined, onClick: submit, children: submitLabel })] })] }));
}
