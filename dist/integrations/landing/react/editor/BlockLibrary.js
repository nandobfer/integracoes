"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AlertTriangle, Code2, Heading, Image, LayoutGrid, LayoutTemplate, Link2, List, LogIn, Menu, Minus, MousePointerClick, Quote, Sparkles, SunMoon, Type, Highlighter } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../react/ui/dialog.js";
import { addableSectionTypes, createLandingBlock, createLandingSection, sectionInsertIndex } from "../../document/factory.js";
import { blockAllowedIn, findSection, sectionLabel } from "../../document/rules.js";
import { useLandingEditor } from "./controller.js";
const ICONS = {
    heading: Heading,
    text: Type,
    image: Image,
    list: List,
    cards: LayoutGrid,
    quote: Quote,
    separator: Minus,
    highlight: Highlighter,
    button: MousePointerClick,
    session: LogIn,
    code: Code2,
    logo: Sparkles,
    menu: Menu,
    theme: SunMoon,
    links: Link2,
    sparkles: Sparkles,
};
function Option({ icon, title, description, warning, onClick }) {
    const Icon = ICONS[icon] ?? LayoutTemplate;
    return (_jsxs("button", { type: "button", onClick: onClick, className: "flex items-start gap-3 rounded-md border p-3 text-left transition-colors hover:border-primary hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none", children: [_jsx(Icon, { "aria-hidden": true, className: "mt-0.5 size-5 shrink-0 text-primary" }), _jsxs("span", { className: "flex flex-col gap-0.5", children: [_jsx("span", { className: "text-sm font-medium", children: title }), _jsx("span", { className: "text-xs text-muted-foreground", children: description }), warning && (_jsxs("span", { className: "mt-1 flex items-start gap-1 text-xs text-foreground", children: [_jsx(AlertTriangle, { "aria-hidden": true, className: "mt-0.5 size-3 shrink-0 text-warning" }), warning] }))] })] }));
}
export function BlockLibrary({ target, onClose }) {
    const editor = useLandingEditor();
    const model = editor.model;
    const section = target?.kind === "block" ? findSection(editor.doc, target.sectionId) : null;
    const addBlock = (tipo) => {
        if (target?.kind !== "block")
            return;
        const block = createLandingBlock(model, tipo);
        if (editor.apply([{ op: "insert-block", secao: target.sectionId, indice: target.index, bloco: block }], { label: `Adicionar ${model.blocos[tipo]?.label ?? "elemento"}`, confirm: true })) {
            editor.select({ kind: "block", id: block.id });
            editor.setPanelTab("elemento");
        }
        onClose();
    };
    const addSection = (tipo) => {
        if (target?.kind !== "section")
            return;
        const type = model.secoes[tipo];
        const created = type?.nova() ?? createLandingSection(tipo);
        const next = { ...created, blocos: created.blocos.map((block) => ({ ...block })) };
        if (editor.apply([{ op: "insert-section", indice: sectionInsertIndex(model, editor.doc, tipo, target.index), secao: next }], { label: `Adicionar a seção ${type?.label ?? ""}`.trim(), confirm: true })) {
            editor.select({ kind: "section", id: next.id });
            editor.setPanelTab("elemento");
        }
        onClose();
    };
    const present = new Set(editor.doc.secoes.flatMap((item) => item.blocos.map((block) => block.tipo)));
    const blocks = section ? Object.values(model.blocos).filter((type) => type.novo && blockAllowedIn(model, section.section.tipo, type.tipo) && !(type.unico && present.has(type.tipo))) : [];
    const sections = target?.kind === "section" ? addableSectionTypes(model, editor.doc).map((tipo) => model.secoes[tipo]) : [];
    return (_jsx(Dialog, { open: target !== null, onOpenChange: (open) => !open && onClose(), children: _jsxs(DialogContent, { className: "max-h-[85vh] max-w-2xl overflow-y-auto", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: target?.kind === "section" ? "Adicionar seção" : "Adicionar elemento" }), _jsx(DialogDescription, { children: target?.kind === "section" ? "A seção entra neste ponto da página, já selecionada." : section ? `Os elementos que cabem na seção ${sectionLabel(model, section.section)}. O novo entra neste ponto, já selecionado.` : "" })] }), _jsxs("div", { className: "grid gap-2 sm:grid-cols-2", children: [target?.kind === "block" && blocks.map((type) => _jsx(Option, { icon: type.icone, title: type.label, description: type.descricao, warning: type.aviso, onClick: () => addBlock(type.tipo) }, type.tipo)), target?.kind === "section" && sections.map((type) => _jsx(Option, { icon: "cards", title: type.label, description: type.descricao, onClick: () => addSection(type.tipo) }, type.tipo))] }), target?.kind === "block" && blocks.length === 0 && _jsx("p", { className: "text-sm text-muted-foreground", children: "Nenhum elemento novo cabe nesta se\u00E7\u00E3o." })] }) }));
}
