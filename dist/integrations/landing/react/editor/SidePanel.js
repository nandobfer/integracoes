"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useId, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArchiveRestore, ArrowDown, ArrowUp, Eye, EyeOff, Info, MousePointerClick } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { apiErrorMessage } from "../../../../react/runtime.js";
import { Badge } from "../../../../react/ui/badge.js";
import { Button } from "../../../../react/ui/button.js";
import { Input } from "../../../../react/ui/input.js";
import { Label } from "../../../../react/ui/label.js";
import { Textarea } from "../../../../react/ui/textarea.js";
import { Switch } from "../../../../react/ui/switch.js";
import { OptionTabs } from "../../../../react/ui/option-tabs.js";
import { cn } from "../../../../react/lib/utils.js";
import { factoryBlockSpacing, factorySectionSpacing } from "../../document/factory.js";
import { findBlock, findSection, sectionLabel, sectionMovable } from "../../document/rules.js";
import { LANDING_COLUMNS, LANDING_FONT_WEIGHTS, LANDING_FONT_WEIGHT_LABELS, LANDING_LAYOUT_MODE_LABELS, LANDING_LINE_HEIGHTS, LANDING_LINE_HEIGHT_LABELS, LANDING_TEXT_ALIGNS, LANDING_TEXT_ALIGN_LABELS, LANDING_TEXT_SIZES, LANDING_TEXT_SIZE_LABELS } from "../../document/tokens.js";
import { landingEditorApi, landingEditorKeys } from "./api.js";
import { useLandingEditor } from "./controller.js";
import { FieldEditor } from "./FieldEditors.js";
import { targetLabel } from "./fields.js";
import { deviceLabel, OptionSelect, PaletteControl, SpacingControl, valueForDevice, withDeviceValue } from "./TokenControls.js";
import { VersionDialog } from "./VersionDialog.js";
import { PageDesignerPanel } from "./ai/PageDesignerPanel.js";
import { BlockMotionPanel, PageMotionPanel, SectionMotionPanel } from "./MotionControls.js";
/** Painel auxiliar ao lado da prévia: elemento selecionado, estilo de texto, página (SEO e menu), histórico e IA. */
const TABS = [
    { value: "elemento", label: "Elemento" },
    { value: "estilo", label: "Estilo" },
    { value: "movimento", label: "Movimento" },
    { value: "pagina", label: "Página" },
    { value: "historico", label: "Histórico" },
];
const formatDateTime = (iso) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
function Empty({ text }) {
    return (_jsxs("div", { className: "flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground", children: [_jsx(MousePointerClick, { "aria-hidden": true, className: "size-6" }), text] }));
}
function Note({ children, tone = "muted" }) {
    return (_jsxs("p", { className: cn("flex gap-2 rounded-md px-3 py-2 text-xs", tone === "warning" ? "bg-warning/15 text-foreground" : "bg-muted text-muted-foreground"), children: [_jsx(Info, { "aria-hidden": true, className: "mt-0.5 size-3.5 shrink-0" }), _jsx("span", { children: children })] }));
}
function BlockPanel({ block }) {
    const editor = useLandingEditor();
    const type = editor.model.blocos[block.tipo];
    const location = findBlock(editor.doc, block.id);
    const grid = location?.section.layout.modo === "grade";
    const lockedBy = editor.lockedBy(block.id);
    const disabled = !editor.canEdit || Boolean(lockedBy);
    const setSpacing = (campo, valor, label) => editor.apply([{ op: "set-block-spacing", bloco: block.id, campo, valor }], { label, confirm: true });
    const fallback = factoryBlockSpacing(editor.model, block.id);
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold", children: targetLabel(editor.model, editor.doc, block.id) }), type?.descricao && _jsx("p", { className: "text-xs text-muted-foreground", children: type.descricao })] }), lockedBy && _jsx(Note, { tone: "warning", children: `${lockedBy} está editando este elemento. Os campos voltam a ficar disponíveis quando a edição terminar.` }), block.origem === "ia" && _jsx(Note, { children: "Gerado pela IA: altera\u00E7\u00F5es autom\u00E1ticas n\u00E3o mexem neste elemento sem voc\u00EA pedir." }), type?.aviso && _jsx(Note, { tone: "warning", children: type.aviso }), type?.somenteLeitura ? (_jsx(Note, { children: type.somenteLeitura })) : (type?.fields.map((def) => _jsx(FieldEditor, { block: block, def: def, base: "", disabled: disabled }, def.path))), _jsxs("div", { className: "flex flex-col gap-3 border-t pt-4", children: [_jsxs("p", { className: "text-sm font-semibold", children: ["Espa\u00E7amento \u00B7 ", deviceLabel(editor.device)] }), _jsx(SpacingControl, { label: "Espa\u00E7o antes", value: block.espacamento.antes, device: editor.device, steps: editor.model.espacamentos, disabled: disabled, onChange: (next) => setSpacing("antes", next, "Espaço antes"), onDefault: () => setSpacing("antes", fallback.antes, "Espaço antes: padrão") }), _jsx(SpacingControl, { label: "Espa\u00E7o depois", value: block.espacamento.depois, device: editor.device, steps: editor.model.espacamentos, disabled: disabled, onChange: (next) => setSpacing("depois", next, "Espaço depois"), onDefault: () => setSpacing("depois", fallback.depois, "Espaço depois: padrão") }), grid && (_jsx(OptionSelect, { label: `Colunas ocupadas · ${deviceLabel(editor.device)}`, value: valueForDevice(block.colunas, editor.device).value, options: LANDING_COLUMNS.map((n) => ({ value: n, label: `${n}` })), disabled: !editor.canEdit, onChange: (next) => editor.apply([{ op: "set-block-columns", bloco: block.id, valor: withDeviceValue(block.colunas, editor.device, next) }], { label: "Colunas do bloco", confirm: true }) }))] })] }));
}
function SectionPanel({ section }) {
    const editor = useLandingEditor();
    const type = editor.model.secoes[section.tipo];
    const set = (campo, valor, label) => editor.apply([{ op: "set-section", secao: section.id, campo, valor }], { label, confirm: true });
    const fallback = factorySectionSpacing(editor.model, section.id);
    const switchId = `secao-visivel-${section.id}`;
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsxs("div", { children: [_jsxs("p", { className: "text-sm font-semibold", children: ["Se\u00E7\u00E3o ", sectionLabel(editor.model, section)] }), type?.descricao && _jsx("p", { className: "text-xs text-muted-foreground", children: type.descricao })] }), editor.model.menu && _jsx(SectionNameField, { section: section }), _jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsxs("div", { className: "flex items-center justify-between gap-3", children: [_jsx(Label, { htmlFor: switchId, children: "Aparece na p\u00E1gina" }), _jsx(Switch, { id: switchId, checked: section.visivel, disabled: !editor.canEdit || type?.obrigatoria, "aria-describedby": type?.obrigatoria ? `${switchId}-motivo` : undefined, onCheckedChange: (checked) => set("visivel", checked, checked ? "Mostrar seção" : "Esconder seção") })] }), type?.obrigatoria && (_jsx("p", { id: `${switchId}-motivo`, className: "text-xs text-muted-foreground", children: "Se\u00E7\u00E3o obrigat\u00F3ria: n\u00E3o pode ser escondida." }))] }), _jsx(OptionSelect, { label: "Arranjo dos blocos", value: section.layout.modo, options: ["pilha", "grade"].map((value) => ({ value, label: LANDING_LAYOUT_MODE_LABELS[value] })), disabled: !editor.canEdit, onChange: (next) => set("layout.modo", next ?? "pilha", "Arranjo da seção") }), section.layout.modo === "grade" && (_jsx(OptionSelect, { label: `Colunas · ${deviceLabel(editor.device)}`, value: valueForDevice(section.layout.colunas, editor.device).value, options: LANDING_COLUMNS.map((n) => ({ value: n, label: `${n}` })), disabled: !editor.canEdit, onChange: (next) => set("layout.colunas", withDeviceValue(section.layout.colunas, editor.device, next), "Colunas da seção") })), _jsxs("div", { className: "flex flex-col gap-3 border-t pt-4", children: [_jsxs("p", { className: "text-sm font-semibold", children: ["Espa\u00E7amento \u00B7 ", deviceLabel(editor.device)] }), _jsx(SpacingControl, { label: "Respiro de cima", value: section.espacamento.topo, device: editor.device, steps: editor.model.espacamentos, disabled: !editor.canEdit, onChange: (next) => set("espacamento.topo", next, "Respiro de cima"), onDefault: () => set("espacamento.topo", fallback.topo, "Respiro de cima: padrão") }), _jsx(SpacingControl, { label: "Respiro de baixo", value: section.espacamento.base, device: editor.device, steps: editor.model.espacamentos, disabled: !editor.canEdit, onChange: (next) => set("espacamento.base", next, "Respiro de baixo"), onDefault: () => set("espacamento.base", fallback.base, "Respiro de baixo: padrão") }), _jsx(SpacingControl, { label: "Espa\u00E7o entre os blocos", value: section.espacamento.gap, device: editor.device, steps: editor.model.espacamentos, disabled: !editor.canEdit, onChange: (next) => set("espacamento.gap", next, "Espaço entre os blocos"), onDefault: () => set("espacamento.gap", fallback.gap, "Espaço entre os blocos: padrão") })] })] }));
}
function ElementTab() {
    const editor = useLandingEditor();
    const selection = editor.selection;
    if (!selection)
        return _jsx(Empty, { text: "Clique em um elemento da pr\u00E9via para edit\u00E1-lo aqui. Clique em um texto para edit\u00E1-lo no pr\u00F3prio lugar." });
    if (selection.kind === "block") {
        const found = findBlock(editor.doc, selection.id);
        return found ? _jsx(BlockPanel, { block: found.block }) : _jsx(Empty, { text: "O elemento n\u00E3o existe mais." });
    }
    const found = findSection(editor.doc, selection.id);
    return found ? _jsx(SectionPanel, { section: found.section }) : _jsx(Empty, { text: "A se\u00E7\u00E3o n\u00E3o existe mais." });
}
function MotionTab() {
    const editor = useLandingEditor();
    const selection = editor.selection;
    if (!selection)
        return _jsx(Empty, { text: "Selecione um elemento ou uma se\u00E7\u00E3o na pr\u00E9via para mudar a anima\u00E7\u00E3o de entrada, o efeito ao passar o mouse e os detalhes animados." });
    if (selection.kind === "block") {
        const found = findBlock(editor.doc, selection.id);
        return found ? _jsx(BlockMotionPanel, { block: found.block }) : _jsx(Empty, { text: "O elemento n\u00E3o existe mais." });
    }
    const found = findSection(editor.doc, selection.id);
    if (!found)
        return _jsx(Empty, { text: "A se\u00E7\u00E3o n\u00E3o existe mais." });
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsxs("p", { className: "text-sm font-semibold", children: ["Se\u00E7\u00E3o ", sectionLabel(editor.model, found.section)] }), _jsx(SectionMotionPanel, { section: found.section })] }));
}
/** "Itens do menu": a lista do bloco de menu do kit (editar, adicionar, remover e reordenar). */
function MenuItems() {
    const editor = useLandingEditor();
    const menu = editor.model.menu;
    const found = editor.doc.secoes.flatMap((section) => section.blocos).find((block) => block.tipo === menu.bloco);
    const def = editor.model.blocos[menu.bloco]?.fields.find((field) => field.path === menu.campo);
    const lockedBy = found ? editor.lockedBy(found.id) : null;
    return (_jsxs("section", { className: "flex flex-col gap-3 border-t pt-4", "aria-labelledby": "landing-menu-titulo", children: [_jsx("p", { id: "landing-menu-titulo", className: "text-sm font-semibold", children: "Itens do menu" }), !found || !def ? (_jsx(Note, { children: `O menu não está na página. Adicione o elemento "${editor.model.blocos[menu.bloco]?.label ?? "Menu"}" no topo para montar os itens.` })) : (_jsxs(_Fragment, { children: [lockedBy && _jsx(Note, { tone: "warning", children: `${lockedBy} está editando o menu. Os itens voltam a ficar disponíveis quando a edição terminar.` }), _jsx(FieldEditor, { block: found, def: def, base: "", disabled: !editor.canEdit || Boolean(lockedBy) })] }))] }));
}
function SectionNameField({ section }) {
    const editor = useLandingEditor();
    const op = (value) => ({ op: "set-section", secao: section.id, campo: "rotuloMenu", valor: value.trim() ? value : null });
    return (_jsx(SimpleText, { label: "Nome da se\u00E7\u00E3o", optional: true, max: editor.model.limites.rotuloMenu, value: section.rotuloMenu ?? "", disabled: !editor.canEdit, check: (value) => editor.check([op(value)]), commit: (value, final) => editor.apply([op(value)], { label: "Nome da seção", key: `nome:${section.id}`, confirm: final }) }));
}
function StyleTab() {
    const editor = useLandingEditor();
    const found = editor.selection?.kind === "block" ? findBlock(editor.doc, editor.selection.id) : null;
    if (!found)
        return _jsx(Empty, { text: "Selecione um texto na pr\u00E9via para mudar fonte, cor, peso, tamanho, altura de linha e alinhamento." });
    const block = found.block;
    if (!editor.model.blocos[block.tipo]?.estilo)
        return _jsx(Empty, { text: "Este elemento n\u00E3o tem estilo de texto." });
    const set = (campo, valor, label) => editor.apply([{ op: "set-style", bloco: block.id, campo, valor }], { label, confirm: true });
    const disabled = !editor.canEdit;
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsx("p", { className: "text-sm font-semibold", children: targetLabel(editor.model, editor.doc, block.id) }), _jsx(OptionSelect, { label: "Fonte", value: block.estilo.fonte, options: editor.model.fontes.map((font) => ({ value: font.token, label: font.label })), disabled: disabled, onChange: (next) => set("fonte", next, "Fonte") }), _jsx(PaletteControl, { label: "Cor (paleta do tema)", value: block.estilo.cor, colors: editor.model.cores, disabled: disabled, onChange: (next) => set("cor", next, "Cor do texto") }), _jsx(OptionSelect, { label: "Peso", value: block.estilo.peso, options: LANDING_FONT_WEIGHTS.map((value) => ({ value, label: LANDING_FONT_WEIGHT_LABELS[value] })), disabled: disabled, onChange: (next) => set("peso", next, "Peso do texto") }), _jsx(OptionSelect, { label: `Tamanho · ${deviceLabel(editor.device)}`, value: valueForDevice(block.estilo.tamanho, editor.device).value, options: LANDING_TEXT_SIZES.map((value) => ({ value, label: LANDING_TEXT_SIZE_LABELS[value] })), disabled: disabled, hint: editor.device === "desktop" ? "No desktop, vale a partir da tela larga; sem escolha, usa o do celular." : undefined, onChange: (next) => set("tamanho", withDeviceValue(block.estilo.tamanho, editor.device, next), "Tamanho do texto") }), _jsx(OptionSelect, { label: "Altura de linha", value: block.estilo.alturaLinha, options: LANDING_LINE_HEIGHTS.map((value) => ({ value, label: LANDING_LINE_HEIGHT_LABELS[value] })), disabled: disabled, onChange: (next) => set("alturaLinha", next, "Altura de linha") }), _jsx(OptionSelect, { label: "Alinhamento", value: block.estilo.alinhamento, options: LANDING_TEXT_ALIGNS.map((value) => ({ value, label: LANDING_TEXT_ALIGN_LABELS[value] })), disabled: disabled, onChange: (next) => set("alinhamento", next, "Alinhamento") })] }));
}
function SearchPreview({ title, description }) {
    return (_jsxs("div", { className: "flex flex-col gap-0.5 rounded-md border bg-background p-3", "aria-label": "Pr\u00E9via na busca", children: [_jsx("span", { className: "text-xs text-muted-foreground", children: "Pr\u00E9via na busca" }), _jsx("span", { className: "truncate text-base text-primary", children: title || "Sem título" }), _jsx("span", { className: "line-clamp-2 text-xs text-muted-foreground", children: description || "Sem descrição" })] }));
}
function PageTab() {
    const editor = useLandingEditor();
    const menuSections = editor.doc.secoes.filter((section) => editor.model.secoes[section.tipo]?.menu);
    const moveSection = (section, delta) => {
        const index = editor.doc.secoes.findIndex((item) => item.id === section.id);
        editor.apply([{ op: "move-section", secao: section.id, indice: index + delta }], { label: "Mover seção", confirm: true });
    };
    return (_jsxs("div", { className: "flex flex-col gap-5", children: [_jsxs("section", { className: "flex flex-col gap-3", "aria-labelledby": "landing-seo-titulo", children: [_jsx("p", { id: "landing-seo-titulo", className: "text-sm font-semibold", children: "Buscadores" }), _jsx(SeoField, { field: "titulo", label: "T\u00EDtulo nos buscadores", max: editor.model.limites.seoTitulo }), _jsx(SeoField, { field: "descricao", label: "Descri\u00E7\u00E3o nos buscadores", max: editor.model.limites.seoDescricao }), _jsx(SearchPreview, { title: editor.doc.seo.titulo, description: editor.doc.seo.descricao })] }), editor.model.menu ? _jsx(MenuItems, {}) : null, !editor.model.menu && menuSections.length > 0 && (_jsxs("section", { className: "flex flex-col gap-3 border-t pt-4", "aria-labelledby": "landing-menu-titulo", children: [_jsx("p", { id: "landing-menu-titulo", className: "text-sm font-semibold", children: "Nomes no menu" }), menuSections.map((section) => (_jsx(MenuField, { section: section }, section.id)))] })), _jsxs("section", { className: "flex flex-col gap-2 border-t pt-4", "aria-labelledby": "landing-secoes-titulo", children: [_jsx("p", { id: "landing-secoes-titulo", className: "text-sm font-semibold", children: "Se\u00E7\u00F5es da p\u00E1gina" }), _jsx("ol", { className: "flex flex-col gap-1", children: editor.doc.secoes.map((section, index) => {
                            const movable = sectionMovable(editor.model, section);
                            const neighbors = (delta) => {
                                const other = editor.doc.secoes[index + delta];
                                return Boolean(other) && sectionMovable(editor.model, other);
                            };
                            return (_jsxs("li", { className: "flex items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-muted", children: [_jsxs("button", { type: "button", className: "flex min-w-0 items-center gap-2 text-left text-sm", onClick: () => editor.select({ kind: "section", id: section.id }), children: [section.visivel ? _jsx(Eye, { "aria-hidden": true, className: "size-3.5 shrink-0 text-muted-foreground" }) : _jsx(EyeOff, { "aria-hidden": true, className: "size-3.5 shrink-0 text-muted-foreground" }), _jsx("span", { className: "truncate", children: sectionLabel(editor.model, section) })] }), editor.canEdit && movable && (_jsxs("span", { className: "flex gap-1", children: [_jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "size-6", "aria-label": `Subir a seção ${sectionLabel(editor.model, section)}`, disabled: !neighbors(-1), onClick: () => moveSection(section, -1), children: _jsx(ArrowUp, { "aria-hidden": true, className: "size-3.5" }) }), _jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "size-6", "aria-label": `Descer a seção ${sectionLabel(editor.model, section)}`, disabled: !neighbors(1), onClick: () => moveSection(section, 1), children: _jsx(ArrowDown, { "aria-hidden": true, className: "size-3.5" }) })] }))] }, section.id));
                        }) })] }), _jsx(PageMotionPanel, {})] }));
}
function SeoField({ field, label, max }) {
    const editor = useLandingEditor();
    return (_jsx(SimpleText, { label: label, max: max, value: editor.doc.seo[field], multiline: field === "descricao", disabled: !editor.canEdit, check: (value) => editor.check([{ op: "set-seo", campo: field, valor: value }]), commit: (value, final) => editor.apply([{ op: "set-seo", campo: field, valor: value }], { label, key: `seo:${field}`, confirm: final }) }));
}
function MenuField({ section }) {
    const editor = useLandingEditor();
    const op = (value) => ({ op: "set-section", secao: section.id, campo: "rotuloMenu", valor: value });
    return (_jsx(SimpleText, { label: editor.model.secoes[section.tipo]?.label ?? "Seção", max: editor.model.limites.rotuloMenu, value: section.rotuloMenu ?? "", disabled: !editor.canEdit, check: (value) => editor.check([op(value)]), commit: (value, final) => editor.apply([op(value)], { label: "Nome no menu", key: `menu:${section.id}`, confirm: final }) }));
}
function SimpleText({ label, value, max, multiline, optional, disabled, check, commit }) {
    const id = useId();
    const [local, setLocal] = useState(value);
    const [focused, setFocused] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (!focused)
            setLocal(value);
    }, [value, focused]);
    const change = (next) => {
        setLocal(next);
        const problem = check(next);
        setError(problem);
        if (!problem)
            commit(next, false);
    };
    const common = {
        id,
        value: local,
        disabled,
        "aria-invalid": Boolean(error) || undefined,
        "aria-describedby": `${id}-info`,
        onFocus: () => setFocused(true),
        onBlur: () => {
            setFocused(false);
            if (!check(local))
                commit(local, true);
            else {
                setLocal(value);
                setError(null);
            }
        },
    };
    return (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsxs(Label, { htmlFor: id, children: [label, optional ? _jsx("span", { className: "font-normal text-muted-foreground", children: " (opcional)" }) : null] }), multiline ? _jsx(Textarea, { ...common, rows: 3, onChange: (event) => change(event.target.value) }) : _jsx(Input, { ...common, onChange: (event) => change(event.target.value) }), _jsxs("p", { id: `${id}-info`, className: cn("flex justify-between gap-2 text-xs", error ? "text-destructive" : local.trim().length > max ? "text-destructive" : "text-muted-foreground"), children: [_jsx("span", { children: error ?? "" }), _jsxs("span", { className: "tabular-nums", children: [local.trim().length, "/", max] })] })] }));
}
function HistoryTab() {
    const editor = useLandingEditor();
    const queryClient = useQueryClient();
    const [viewing, setViewing] = useState(null);
    const [restoring, setRestoring] = useState(null);
    const restore = async (versao) => {
        if (editor.hasUnsaved()) {
            toast.warning("Aguarde o rascunho terminar de salvar para restaurar uma versão.");
            return;
        }
        setRestoring(versao);
        try {
            const draft = await landingEditorApi.restore(versao);
            editor.resetDraft({ documento: draft.documento, revisao: draft.revisao });
            toast.success(`Versão ${versao} restaurada no rascunho. Publique para que ela volte a valer.`);
            setViewing(null);
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.state() });
        }
        catch (error) {
            toast.error(apiErrorMessage(error, "Não foi possível restaurar a versão."));
        }
        finally {
            setRestoring(null);
        }
    };
    const draftHistory = editor.state.rascunho?.historico ?? [];
    return (_jsxs("div", { className: "flex flex-col gap-5", children: [_jsxs("section", { className: "flex flex-col gap-2", "aria-labelledby": "landing-versoes-titulo", children: [_jsx("p", { id: "landing-versoes-titulo", className: "text-sm font-semibold", children: "Vers\u00F5es publicadas" }), editor.state.historico.length === 0 ? (_jsx("p", { className: "text-sm text-muted-foreground", children: "Nenhuma vers\u00E3o publicada: a p\u00E1gina usa o conte\u00FAdo de f\u00E1brica." })) : (_jsx("ul", { className: "divide-y rounded-md border", children: editor.state.historico.map((item) => (_jsxs("li", { className: "flex flex-col gap-1 px-3 py-2", children: [_jsxs("span", { className: "flex items-center gap-2 text-sm font-medium", children: ["Vers\u00E3o ", item.versao, item.versao === editor.state.vigente?.versao && _jsx(Badge, { variant: "success", children: "Vigente" })] }), _jsxs("span", { className: "text-xs text-muted-foreground", children: [formatDateTime(item.publicadoEm), item.publicadoPorNome ? ` · ${item.publicadoPorNome}` : "", item.notas ? ` · ${item.notas}` : ""] }), _jsxs("span", { className: "flex gap-1", children: [_jsxs(Button, { type: "button", size: "sm", variant: "ghost", "aria-label": `Ver versão ${item.versao}`, onClick: () => setViewing(item.versao), children: [_jsx(Eye, { "aria-hidden": true }), "Ver"] }), editor.canEdit && (_jsxs(Button, { type: "button", size: "sm", variant: "ghost", "aria-label": `Restaurar a versão ${item.versao} no rascunho`, disabled: restoring === item.versao, onClick: () => void restore(item.versao), children: [_jsx(ArchiveRestore, { "aria-hidden": true }), restoring === item.versao ? "Restaurando…" : "Restaurar no rascunho"] }))] })] }, item.versao))) }))] }), editor.canEdit && (_jsxs("section", { className: "flex flex-col gap-2 border-t pt-4", "aria-labelledby": "landing-rascunho-historico", children: [_jsx("p", { id: "landing-rascunho-historico", className: "text-sm font-semibold", children: "Hist\u00F3rico do rascunho" }), draftHistory.length === 0 ? (_jsx("p", { className: "text-sm text-muted-foreground", children: "Nenhuma altera\u00E7\u00E3o confirmada ainda." })) : (_jsx("ul", { className: "flex flex-col gap-2", children: draftHistory.slice(0, 50).map((entry, index) => (_jsxs("li", { className: "text-xs", children: [_jsx("span", { className: "block text-foreground", children: entry.descricao }), _jsxs("span", { className: "text-muted-foreground", children: [formatDateTime(entry.em), entry.porNome ? ` · ${entry.porNome}` : ""] }), entry.pedido && _jsxs("span", { className: "mt-0.5 block italic text-muted-foreground", children: ["Pedido: \u201C", entry.pedido, "\u201D"] })] }, `${entry.em}-${index}`))) }))] })), _jsx(VersionDialog, { versao: viewing, onClose: () => setViewing(null), onRestore: editor.canEdit ? (versao) => void restore(versao) : undefined, restoring: restoring })] }));
}
export function SidePanel({ aiChosen, onAiChosen }) {
    const editor = useLandingEditor();
    const base = editor.model.movimentos ? TABS : TABS.filter((tab) => tab.value !== "movimento");
    const tabs = editor.abilities.ia && editor.canEdit ? [...base, { value: "ia", label: "IA" }] : base;
    return (_jsxs("aside", { className: "flex h-full min-h-0 w-full flex-col border-l bg-card", "aria-label": "Painel do editor", children: [_jsx("div", { className: "border-b p-2", children: _jsx(OptionTabs, { options: tabs, value: editor.panelTab, onChange: editor.setPanelTab, "aria-label": "Painel", size: "xs", className: "w-full" }) }), _jsxs("div", { className: "relative min-h-0 flex-1 overflow-y-auto p-4", "data-testid": "landing-side-panel-scroll", children: [editor.panelTab === "elemento" && _jsx(ElementTab, {}), editor.panelTab === "estilo" && _jsx(StyleTab, {}), editor.panelTab === "movimento" && _jsx(MotionTab, {}), editor.panelTab === "pagina" && _jsx(PageTab, {}), editor.panelTab === "historico" && _jsx(HistoryTab, {}), editor.panelTab === "ia" && _jsx(PageDesignerPanel, { chosen: aiChosen, onChosen: onAiChosen })] })] }));
}
