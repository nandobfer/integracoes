"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Play } from "lucide-react";
import { Button } from "../../../../react/ui/button.js";
import { emptyBlockMotion, emptyPageMotion, emptySectionMotion, LANDING_MOTION_NONE, LANDING_SECTION_SEQUENCE_LABELS, LANDING_SECTION_SEQUENCES, LANDING_SECTION_TRIGGER_LABELS, LANDING_SECTION_TRIGGERS, } from "../../document/definition.js";
import { motionEffectsFor } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
import { targetLabel } from "./fields.js";
import { OptionSelect } from "./TokenControls.js";
/**
 * Movimento no painel (aba "Movimento" e "Animações da página"): só os valores do catálogo do kit, "Padrão" (o do
 * componente) em cada campo, "Nenhuma" para tirar um efeito e "Tocar de novo" para ver a entrada outra vez na prévia.
 */
const timing = (values) => values.map((value) => ({ value: value.token, label: `${value.ms} ms` }));
const onOff = (on, off) => [
    { value: "sim", label: on },
    { value: "nao", label: off },
];
const toBool = (value) => (value === null ? null : value === "sim");
const fromBool = (value) => (value === null ? null : value ? "sim" : "nao");
function ReplayButton({ id }) {
    const editor = useLandingEditor();
    return (_jsxs(Button, { type: "button", variant: "outline", size: "sm", onClick: () => editor.replay(id), disabled: !editor.animations, title: editor.animations ? undefined : "Ligue \"Animações\" na barra para ver na prévia", children: [_jsx(Play, { "aria-hidden": true }), "Tocar de novo"] }));
}
export function BlockMotionPanel({ block }) {
    const editor = useLandingEditor();
    const catalog = editor.model.movimentos;
    const type = editor.model.blocos[block.tipo];
    if (!catalog)
        return null;
    const motion = { ...emptyBlockMotion(), ...block.movimento };
    const declared = type?.movimento ?? {};
    const disabled = !editor.canEdit || Boolean(editor.lockedBy(block.id));
    const set = (campo, valor, label) => editor.apply([{ op: "set-motion", alvo: "bloco", id: block.id, campo, valor }], { label, confirm: true });
    const effects = (list) => [...motionEffectsFor(list, block.tipo).map((effect) => ({ value: effect.token, label: effect.label })), { value: LANDING_MOTION_NONE, label: "Nenhuma" }];
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsx("p", { className: "text-sm font-semibold", children: targetLabel(editor.model, editor.doc, block.id) }), declared.entrada !== false && (_jsxs(_Fragment, { children: [_jsx(OptionSelect, { label: "Entrada", value: motion.entrada, options: effects(catalog.entradas), disabled: disabled, onChange: (next) => set("entrada", next, "Entrada do elemento") }), _jsx(OptionSelect, { label: "Dura\u00E7\u00E3o da entrada", value: motion.duracao, options: timing(catalog.duracoes), disabled: disabled || motion.entrada === LANDING_MOTION_NONE, onChange: (next) => set("duracao", next, "Duração da entrada") }), _jsx(OptionSelect, { label: "Atraso da entrada", value: motion.atraso, options: timing(catalog.atrasos), disabled: disabled || motion.entrada === LANDING_MOTION_NONE, onChange: (next) => set("atraso", next, "Atraso da entrada") })] })), declared.interacao && _jsx(OptionSelect, { label: "Ao passar o mouse", value: motion.interacao, options: effects(catalog.interacoes), disabled: disabled, onChange: (next) => set("interacao", next, "Efeito ao passar o mouse") }), declared.laco && _jsx(OptionSelect, { label: "Anima\u00E7\u00E3o cont\u00EDnua", value: motion.laco, options: effects(catalog.lacos), disabled: disabled, onChange: (next) => set("laco", next, "Animação contínua") }), declared.detalhes && _jsx(OptionSelect, { label: declared.detalhes, value: fromBool(motion.detalhes), options: onOff("Animados", "Parados"), disabled: disabled, onChange: (next) => set("detalhes", toBool(next), declared.detalhes) }), _jsx(ReplayButton, { id: block.id })] }));
}
export function SectionMotionPanel({ section }) {
    const editor = useLandingEditor();
    const catalog = editor.model.movimentos;
    if (!catalog)
        return null;
    const type = editor.model.secoes[section.tipo];
    const motion = { ...emptySectionMotion(), ...section.movimento };
    const disabled = !editor.canEdit;
    const set = (campo, valor, label) => editor.apply([{ op: "set-motion", alvo: "secao", id: section.id, campo, valor }], { label, confirm: true });
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsx(OptionSelect, { label: "Quando os elementos entram", value: motion.gatilho, options: LANDING_SECTION_TRIGGERS.map((value) => ({ value, label: LANDING_SECTION_TRIGGER_LABELS[value] })), disabled: disabled, onChange: (next) => set("gatilho", next, "Gatilho da seção") }), _jsx(OptionSelect, { label: "Sequ\u00EAncia", value: motion.sequencia, options: LANDING_SECTION_SEQUENCES.map((value) => ({ value, label: LANDING_SECTION_SEQUENCE_LABELS[value] })), disabled: disabled, onChange: (next) => set("sequencia", next, "Sequência da seção") }), _jsx(OptionSelect, { label: "Intervalo entre os elementos", value: motion.intervalo, options: timing(catalog.intervalos), disabled: disabled || motion.sequencia === "juntos" || motion.sequencia === "nenhuma", onChange: (next) => set("intervalo", next, "Intervalo da seção") }), type?.movimento?.detalhes && _jsx(OptionSelect, { label: type.movimento.detalhes, value: fromBool(motion.detalhes), options: onOff("Animados", "Parados"), disabled: disabled, onChange: (next) => set("detalhes", toBool(next), type.movimento.detalhes) }), _jsx(ReplayButton, { id: section.id })] }));
}
/** "Animações da página" na aba Página. */
export function PageMotionPanel() {
    const editor = useLandingEditor();
    if (!editor.model.movimentos)
        return null;
    const motion = { ...emptyPageMotion(), ...editor.doc.movimento };
    const set = (campo, valor, label) => editor.apply([{ op: "set-motion", alvo: "pagina", campo, valor }], { label, confirm: true });
    return (_jsxs("section", { className: "flex flex-col gap-3 border-t pt-4", "aria-labelledby": "landing-movimento-pagina", children: [_jsx("p", { id: "landing-movimento-pagina", className: "text-sm font-semibold", children: "Anima\u00E7\u00F5es da p\u00E1gina" }), _jsx(OptionSelect, { label: "Anima\u00E7\u00F5es", value: fromBool(motion.ativo), options: onOff("Ligadas", "Desligadas (tudo parado)"), disabled: !editor.canEdit, onChange: (next) => set("ativo", toBool(next), "Animações da página"), hint: "Quem pede menos movimento no aparelho sempre v\u00EA a p\u00E1gina parada." }), _jsx(OptionSelect, { label: "Rolagem at\u00E9 as se\u00E7\u00F5es", value: fromBool(motion.rolagemSuave), options: onOff("Suave", "Direta"), disabled: !editor.canEdit, onChange: (next) => set("rolagemSuave", toBool(next), "Rolagem até as seções") })] }));
}
