"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Monitor, Plus, Save, Send, Undo2 } from "lucide-react";
import { Button } from "../../../react/ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../react/ui/dialog.js";
import { Input } from "../../../react/ui/input.js";
import { Label } from "../../../react/ui/label.js";
import { SortableList } from "../../../react/ui/sortable-list.js";
import { Switch } from "../../../react/ui/switch.js";
import { Textarea } from "../../../react/ui/textarea.js";
import { GUIDE_LIMITS, GUIDE_MESSAGES, guideContentKey, newGuideStep, sameGuideContentBy } from "../index.js";
import { useDiscardGuideDraft, usePublishGuide, useSaveGuideDraft } from "./hooks.js";
import { newStepId, Notice, useGuiasOptions } from "./options.js";
/**
 * Publicar: nota opcional e "Mostrar de novo para quem já viu" (desligado: quem já viu não vê a versão nova sozinho;
 * ligado: aparece uma vez na próxima visita). Conteúdo igual ao vigente não publica.
 */
export function GuidePublishDialog({ open, onOpenChange, detail, content, onPublished }) {
    const { schemas } = useGuiasOptions();
    const publish = usePublishGuide(detail.id);
    const [notas, setNotas] = useState("");
    const [reexibir, setReexibir] = useState(false);
    const conteudo = open ? content() : null;
    const unchanged = sameGuideContentBy(schemas.guideContentSchema, conteudo, detail.vigente?.conteudo);
    const next = (detail.historico[0]?.versao ?? 0) + 1;
    const confirm = async () => {
        if (!conteudo || unchanged)
            return;
        const done = await publish.mutateAsync({ rev: detail.rev, notas, reexibir, conteudo }).then(() => true, () => false);
        if (!done)
            return;
        setNotas("");
        setReexibir(false);
        onPublished();
        onOpenChange(false);
    };
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: `Publicar a versão ${next}?` }), _jsx(DialogDescription, { children: "A vers\u00E3o nova vira a vigente e vale na pr\u00F3xima abertura do guia. Vers\u00F5es publicadas n\u00E3o mudam." })] }), _jsxs("div", { className: "flex flex-col gap-3", children: [unchanged && _jsx(Notice, { children: GUIDE_MESSAGES.unchanged }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "guide-publish-notes", children: "Resumo das mudan\u00E7as (opcional)" }), _jsx(Textarea, { id: "guide-publish-notes", value: notas, onChange: (event) => setNotas(event.target.value), maxLength: GUIDE_LIMITS.notas, rows: 3 }), _jsx("p", { className: "text-right text-xs text-muted-foreground", children: `${notas.length}/${GUIDE_LIMITS.notas}` })] }), _jsxs("label", { className: "flex items-start gap-3 text-sm", children: [_jsx(Switch, { role: "switch", "aria-label": "Mostrar de novo para quem j\u00E1 viu", checked: reexibir, onCheckedChange: setReexibir }), _jsxs("span", { className: "flex flex-col", children: [_jsx("span", { className: "font-medium", children: "Mostrar de novo para quem j\u00E1 viu" }), _jsx("span", { className: "text-muted-foreground", children: "Ligado, a vers\u00E3o aparece uma vez na pr\u00F3xima visita de quem j\u00E1 viu o guia." })] })] })] }), _jsxs(DialogFooter, { children: [_jsx(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), children: "Cancelar" }), _jsx(Button, { type: "button", disabled: unchanged || publish.isPending, onClick: () => void confirm(), children: publish.isPending ? "Publicando…" : `Publicar versão ${next}` })] })] }) }));
}
/**
 * Editor do guia, com o MESMO schema da API: título e passos (adicionar, remover e reordenar), com os campos de cada
 * passo do app. O rascunho fica no servidor (Salvar rascunho); Desfazer volta para a vigente; Publicar gera a versão
 * nova (o conteúdo do formulário). Prévia (quando o app oferece) abre a tela real com os realces.
 */
export function GuideEditor({ detail }) {
    const options = useGuiasOptions();
    const { schemas, StepFields, preview, UnsavedGuard: Guard, texts } = options;
    const serverContent = detail.rascunho ?? detail.vigente?.conteudo ?? null;
    const serverKey = guideContentKey(serverContent);
    // O conteúdo do servidor (não a revisão): ligar/desligar o guia muda `rev` sem mexer no formulário.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const base = useMemo(() => serverContent ?? { titulo: detail.rotaTitulo, passos: [newGuideStep(newStepId(options))] }, [serverKey]);
    const baseKey = guideContentKey(base);
    const form = useForm({ resolver: zodResolver(schemas.guideContentSchema), mode: "onChange", defaultValues: base });
    const steps = useFieldArray({ control: form.control, name: "passos", keyName: "_key" });
    const save = useSaveGuideDraft(detail.id);
    const discard = useDiscardGuideDraft(detail.id);
    const [publishing, setPublishing] = useState(false);
    const [previewing, setPreviewing] = useState(false);
    const { isDirty, errors, defaultValues } = form.formState;
    // Conteúdo em que o formulário foi (re)iniciado; comparado pelos valores, sem depender do `isDirty` assíncrono.
    const formBaseKey = useRef(baseKey);
    const resetTo = (content) => {
        formBaseKey.current = guideContentKey(content);
        form.reset(content);
    };
    // O guia mudou no servidor enquanto havia edição não salva: avisa, não apaga.
    const conflict = isDirty && guideContentKey(defaultValues) !== baseKey;
    useEffect(() => {
        if (formBaseKey.current === baseKey)
            return;
        const values = guideContentKey(form.getValues());
        // Sem edição pendente (ou já igual ao servidor): acompanha o servidor.
        if (values === formBaseKey.current || values === baseKey) {
            formBaseKey.current = baseKey;
            form.reset(base);
        }
    }, [base, baseKey, form]);
    // Desfazer descarta também o que está no formulário: ele volta à vigente, sem aviso de conflito.
    const undoDraft = () => discard.mutateAsync(detail.rev).then(() => detail.vigente && resetTo(detail.vigente.conteudo), () => undefined);
    const saveDraft = () => form.handleSubmit((conteudo) => save.mutateAsync({ rev: detail.rev, conteudo }).then(() => resetTo(conteudo), () => undefined))();
    const reorder = (ids) => {
        const current = form.getValues("passos");
        const byKey = new Map(steps.fields.map((field, index) => [field._key, current[index]]));
        steps.replace(ids.map((key) => byKey.get(key)).filter(Boolean));
    };
    return (_jsxs(FormProvider, { ...form, children: [_jsxs("div", { className: "flex flex-col gap-4", children: [_jsx(AnimatePresence, { initial: false, children: conflict && (_jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, className: "overflow-hidden", children: _jsx(Notice, { title: "Este guia mudou enquanto voc\u00EA editava", actions: _jsx(Button, { type: "button", size: "sm", variant: "link", className: "h-auto p-0", onClick: () => resetTo(base), children: "Carregar o que est\u00E1 salvo" }), children: texts?.conflictDescription ?? "Outra pessoa alterou o rascunho ou publicou. Suas alterações continuam aqui; salvar ou publicar agora substitui a mudança feita." }) }, "conflito")) }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "guide-title", children: "T\u00EDtulo do guia" }), _jsx(Input, { id: "guide-title", maxLength: GUIDE_LIMITS.tituloGuia, "aria-invalid": Boolean(errors.titulo) || undefined, ...form.register("titulo") }), errors.titulo?.message ? _jsx("p", { className: "text-xs text-destructive", children: errors.titulo.message }) : _jsx("p", { className: "text-xs text-muted-foreground", children: texts?.titleHelper ?? "Aparece no painel do guia." })] }), _jsx(SortableList, { items: steps.fields, getId: (field) => field._key, onReorder: reorder, label: "Passos do guia", handleLabel: (field) => `Mover o passo ${steps.fields.indexOf(field) + 1}`, handleTooltip: "Arraste para reordenar", renderItem: (field, drag) => _jsx(StepFields, { index: steps.fields.indexOf(field), rota: detail.rota, handle: drag.handle, canRemove: steps.fields.length > 1, onRemove: () => steps.remove(steps.fields.indexOf(field)) }) }), _jsx(AnimatePresence, { children: errors.passos?.root?.message && (_jsx(motion.p, { initial: { opacity: 0 }, animate: { opacity: 1 }, className: "text-xs text-destructive", children: errors.passos.root.message })) }), _jsx("div", { children: _jsxs(Button, { type: "button", size: "sm", variant: "outline", disabled: steps.fields.length >= GUIDE_LIMITS.passos, onClick: () => steps.append(newGuideStep(newStepId(options))), children: [_jsx(Plus, { "aria-hidden": true }), "Adicionar passo"] }) }), _jsxs("div", { className: "flex flex-wrap justify-end gap-2 border-t pt-3", children: [detail.rascunho && detail.vigente && (_jsxs(Button, { type: "button", variant: "ghost", disabled: discard.isPending, onClick: () => void undoDraft(), children: [_jsx(Undo2, { "aria-hidden": true }), "Desfazer"] })), preview?.canOpen(detail.rota) && (_jsxs(Button, { type: "button", variant: "outline", onClick: () => setPreviewing(true), children: [_jsx(Monitor, { "aria-hidden": true }), "Pr\u00E9via"] })), _jsxs(Button, { type: "button", variant: "outline", disabled: !isDirty || save.isPending, onClick: () => void saveDraft(), children: [_jsx(Save, { "aria-hidden": true }), save.isPending ? "Salvando…" : "Salvar rascunho"] }), _jsxs(Button, { type: "button", onClick: () => void form.handleSubmit(() => setPublishing(true))(), children: [_jsx(Send, { "aria-hidden": true }), "Publicar"] })] })] }), _jsx(GuidePublishDialog, { open: publishing, onOpenChange: setPublishing, detail: detail, content: () => form.getValues(), onPublished: () => resetTo(form.getValues()) }), preview && (_jsx(preview.Dialog, { open: previewing, rota: detail.rota, title: "Pr\u00E9via do guia", confirmLabel: "Abrir pr\u00E9via", onOpenChange: setPreviewing, onConfirm: (scope) => {
                    preview.open(detail.rota, scope, form.getValues());
                    setPreviewing(false);
                } })), Guard && _jsx(Guard, { dirty: isDirty, onDiscard: () => resetTo(base) })] }));
}
