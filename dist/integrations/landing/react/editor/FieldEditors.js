"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "../../../../react/ui/button.js";
import { Input } from "../../../../react/ui/input.js";
import { Label } from "../../../../react/ui/label.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../react/ui/select.js";
import { Switch } from "../../../../react/ui/switch.js";
import { Textarea } from "../../../../react/ui/textarea.js";
import { readLandingPath } from "../../document/ops.js";
import { useLandingEditor } from "./controller.js";
import { landingEditorApi } from "./api.js";
import { apiErrorMessage } from "../../../../react/runtime.js";
/**
 * Campos do painel auxiliar a partir dos `fields` do tipo de bloco (as MESMAS regras da publicação: o que o schema
 * recusaria não entra no rascunho e o motivo aparece embaixo do campo).
 */
const NONE = "__nenhum__";
function read(block, path) {
    try {
        return readLandingPath(block.conteudo, path);
    }
    catch {
        return undefined;
    }
}
/** Texto com estado local: digitar não pula o cursor; só o válido entra no rascunho. */
function TextField({ def, value, disabled, onCommit, check }) {
    const id = useId();
    const [local, setLocal] = useState(value);
    const [focused, setFocused] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (!focused)
            setLocal(value);
    }, [value, focused]);
    const multiline = def.kind === "texto" && def.multilinha;
    const change = (next) => {
        setLocal(next);
        const problem = check(next);
        setError(problem);
        if (!problem)
            onCommit(next, false);
    };
    const common = {
        id,
        value: local,
        disabled,
        maxLength: def.max + 50,
        "aria-invalid": Boolean(error) || undefined,
        "aria-describedby": `${id}-info`,
        onFocus: () => setFocused(true),
        onBlur: () => {
            setFocused(false);
            if (!check(local))
                onCommit(local, true);
            else {
                setLocal(value);
                setError(null);
            }
        },
    };
    return (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: id, children: def.label }), multiline ? _jsx(Textarea, { ...common, rows: 3, onChange: (event) => change(event.target.value) }) : _jsx(Input, { ...common, onChange: (event) => change(event.target.value) }), _jsxs("p", { id: `${id}-info`, className: `flex justify-between gap-2 text-xs ${error ? "text-destructive" : "text-muted-foreground"}`, children: [_jsx("span", { children: error ?? "" }), _jsxs("span", { className: "tabular-nums", children: [local.trim().length, "/", def.max] })] })] }));
}
/** Envio de imagem (PNG, JPEG, WebP ou GIF até 10 MB) para o armazenamento do app. */
function ImageUpload({ disabled, onUploaded }) {
    const id = useId();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const upload = async (file) => {
        if (!file)
            return;
        setBusy(true);
        setError(null);
        try {
            const result = await landingEditorApi.upload(file, "imagem");
            if (result.url)
                onUploaded(result.url);
        }
        catch (failure) {
            setError(apiErrorMessage(failure, "Não foi possível enviar a imagem."));
        }
        finally {
            setBusy(false);
        }
    };
    return (_jsxs("div", { className: "flex flex-col gap-1", children: [_jsx(Label, { htmlFor: id, children: "Enviar imagem" }), _jsx(Input, { id: id, type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", disabled: disabled || busy, "aria-describedby": `${id}-info`, onChange: (event) => void upload(event.target.files?.[0]) }), _jsx("p", { id: `${id}-info`, className: `text-xs ${error ? "text-destructive" : "text-muted-foreground"}`, children: busy ? "Enviando…" : (error ?? "PNG, JPEG, WebP ou GIF, até 10 MB.") })] }));
}
export function FieldEditor({ block, def, base, disabled }) {
    const editor = useLandingEditor();
    const id = useId();
    const path = base ? `${base}.${def.path}` : def.path;
    const value = read(block, path);
    const op = (valor) => ({ op: "set-field", bloco: block.id, campo: path, valor });
    const label = `Editar ${def.label.toLowerCase()}`;
    const set = (valor, options = {}) => editor.apply([op(valor)], { label, key: options.key ? `painel:${block.id}:${path}` : null, confirm: options.confirm ?? true });
    switch (def.kind) {
        case "texto":
        case "url":
            return _jsx(TextField, { def: def, value: typeof value === "string" ? value : "", disabled: disabled, check: (next) => editor.check([op(next)]), onCommit: (next, final) => set(next, { key: true, confirm: final }) });
        case "selecao":
            return (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: id, children: def.label }), _jsxs(Select, { value: typeof value === "string" ? value : NONE, disabled: disabled, onValueChange: (next) => set(next === NONE ? null : next), children: [_jsx(SelectTrigger, { id: id, children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [def.opcional && _jsx(SelectItem, { value: NONE, children: "Nenhum" }), def.opcoes.map((option) => (_jsx(SelectItem, { value: option.valor, children: option.label }, option.valor)))] })] })] }));
        case "booleano":
            return (_jsxs("div", { className: "flex items-center justify-between gap-3", children: [_jsx(Label, { htmlFor: id, children: def.label }), _jsx(Switch, { id: id, checked: value === true, disabled: disabled, onCheckedChange: (checked) => set(checked) })] }));
        case "imagem":
            return (_jsxs("div", { className: "flex flex-col gap-2", children: [_jsx(ImageUpload, { disabled: disabled, onUploaded: (url) => set(url) }), _jsx(TextField, { def: { kind: "url", path: def.path, label: `${def.label} (endereço https://)`, max: 500 }, value: typeof value === "string" ? value : "", disabled: disabled, check: (next) => editor.check([op(next)]), onCommit: (next, final) => set(next, { key: true, confirm: final }) })] }));
        case "codigo":
            return null;
        case "lista":
            return _jsx(ListEditor, { block: block, def: def, path: path, disabled: disabled });
    }
}
function ListEditor({ block, def, path, disabled }) {
    const editor = useLandingEditor();
    const items = read(block, path) ?? [];
    const setList = (next, label) => editor.apply([{ op: "set-field", bloco: block.id, campo: path, valor: next }], { label, confirm: true });
    const move = (index, delta) => {
        const next = [...items];
        const [item] = next.splice(index, 1);
        next.splice(index + delta, 0, item);
        setList(next, `Mover ${def.itemLabel.toLowerCase()}`);
    };
    return (_jsxs("fieldset", { className: "flex flex-col gap-3", children: [_jsxs("legend", { className: "mb-1 text-sm font-medium", children: [def.label, " (", items.length, " de ", def.max, ")"] }), items.map((item, index) => (_jsxs("div", { className: "flex flex-col gap-3 rounded-md border bg-muted/30 p-3", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsxs("span", { className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: [def.itemLabel, " ", index + 1] }), _jsxs("span", { className: "flex gap-1", children: [_jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "size-7", "aria-label": `Subir ${def.itemLabel.toLowerCase()} ${index + 1}`, disabled: disabled || index === 0, onClick: () => move(index, -1), children: _jsx(ArrowUp, { "aria-hidden": true, className: "size-3.5" }) }), _jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "size-7", "aria-label": `Descer ${def.itemLabel.toLowerCase()} ${index + 1}`, disabled: disabled || index === items.length - 1, onClick: () => move(index, 1), children: _jsx(ArrowDown, { "aria-hidden": true, className: "size-3.5" }) }), _jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "size-7", "aria-label": `Remover ${def.itemLabel.toLowerCase()} ${index + 1}`, disabled: disabled || items.length <= def.min, title: items.length <= def.min ? `Mantenha ao menos ${def.min}` : undefined, onClick: () => setList(items.filter((other) => other.id !== item.id), `Remover ${def.itemLabel.toLowerCase()}`), children: _jsx(Trash2, { "aria-hidden": true, className: "size-3.5" }) })] })] }), def.campos.map((field) => (_jsx(FieldEditor, { block: block, def: field, base: `${path}.#${item.id}`, disabled: disabled }, field.path)))] }, item.id))), items.length <= def.min && _jsxs("p", { className: "text-xs text-muted-foreground", children: ["Mantenha ao menos ", def.min, "."] }), _jsxs(Button, { type: "button", variant: "outline", size: "sm", disabled: disabled || items.length >= def.max, onClick: () => setList([...items, def.novoItem()], `Adicionar ${def.itemLabel.toLowerCase()}`), children: [_jsx(Plus, { "aria-hidden": true }), items.length >= def.max ? `Limite de ${def.max} atingido` : `Adicionar ${def.itemLabel.toLowerCase()}`] })] }));
}
