"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Component, createContext, Fragment, useContext, useLayoutEffect, useRef } from "react";
import { blockTextClasses, blockWrapperClasses, sectionLayoutClasses, sectionPaddingClasses } from "./document/classes.js";
import { emptyBlockMotion, emptyPageMotion, emptySectionMotion, LANDING_SLOT_TYPE } from "./document/definition.js";
export { landingVisibleHref } from "./document/rules.js";
export { landingSizeClassName } from "./document/classes.js";
export { sizeClasses } from "./document/tokens.js";
import { cn } from "../../react/lib/utils.js";
/** Movimento da página com os padrões (`null` = padrão do componente). */
export const landingPageMotion = (document) => ({ ...emptyPageMotion(), ...document.movimento });
export const landingSectionMotion = (section) => ({ ...emptySectionMotion(), ...section.movimento });
export const landingBlockMotion = (block) => ({ ...emptyBlockMotion(), ...block.movimento });
/** As animações da página estão ligadas? (só `false` desliga). */
export const landingMotionEnabled = (document) => document.movimento?.ativo !== false;
export function defineLandingView(view) {
    return view;
}
export const LandingEditorBridgeContext = createContext(null);
export const useLandingEditorBridge = () => useContext(LandingEditorBridgeContext);
const BlockContext = createContext(null);
/** Bloco sendo renderizado (para `LandingText`). */
export const useLandingBlock = () => useContext(BlockContext);
function EditableText({ as: Tag = "span", field, value, blockId, bridge, ...rest }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const element = ref.current;
        if (!element)
            return;
        element.textContent = value;
        element.focus();
        const range = element.ownerDocument.createRange();
        range.selectNodeContents(element);
        const selection = element.ownerDocument.defaultView?.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        // Só ao abrir a edição: depois o texto é da pessoa (sem pular o cursor a cada tecla).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const text = () => (ref.current?.textContent ?? "").replace(/\u00a0/g, " ");
    const onKeyDown = (event) => {
        if (event.key === "Escape") {
            event.preventDefault();
            bridge.onFieldCancel(blockId, field);
        }
        else if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            bridge.onFieldCommit(blockId, field, text());
        }
    };
    return (_jsx(Tag, { ...rest, ref: ref, "data-landing-field": field, "data-landing-editing": "", contentEditable: "plaintext-only", suppressContentEditableWarning: true, spellCheck: true, role: "textbox", "aria-label": "Editar texto", onInput: () => bridge.onFieldInput(blockId, field, text()), onKeyDown: onKeyDown, onBlur: () => bridge.onFieldCommit(blockId, field, text()) }));
}
/** Texto de um campo do bloco: na página, só o texto; no editor, marcado e editável no próprio lugar. */
export function LandingText({ as: Tag = "span", field, value, ...rest }) {
    const bridge = useLandingEditorBridge();
    const block = useLandingBlock();
    if (bridge && block && bridge.isEditing(block.id, field))
        return _jsx(EditableText, { as: Tag, field: field, value: value, blockId: block.id, bridge: bridge, ...rest });
    return (_jsx(Tag, { ...rest, ...(bridge ? { "data-landing-field": field } : {}), children: value }));
}
// ── Falha de um bloco não derruba a página ────────────────────────────────────
class BlockBoundary extends Component {
    state = { error: null };
    static getDerivedStateFromError(error) {
        return { error };
    }
    componentDidCatch(_error, _info) {
        // A página continua: o bloco some (visitante) ou mostra o erro (editor).
    }
    render() {
        return this.state.error ? this.props.fallback(this.state.error) : this.props.children;
    }
}
// ── Slot de código ────────────────────────────────────────────────────────────
/** HTML do slot (já sanitizado no servidor). Vazio: nada para o visitante. */
function SlotView({ block }) {
    const html = typeof block.conteudo.html === "string" ? block.conteudo.html : "";
    return _jsx("div", { "data-landing-slot": String(block.conteudo.nome ?? ""), dangerouslySetInnerHTML: { __html: html } });
}
export const slotIsEmpty = (block) => typeof block.conteudo.html !== "string" || !block.conteudo.html.replace(/<[^>]*>/g, "").trim() && !/<(img|svg|hr|video|picture)\b/i.test(block.conteudo.html);
// ── Documento ────────────────────────────────────────────────────────────────
function BlockView({ block, section, index, ownLayout, document, model, view, context, bridge }) {
    const isSlot = block.tipo === LANDING_SLOT_TYPE;
    const empty = isSlot && slotIsEmpty(block);
    if (empty && !bridge)
        return null;
    const Renderer = view.blocks[block.tipo];
    if (!Renderer && !isSlot)
        return null;
    const SlotPlaceholder = bridge?.SlotPlaceholder;
    const content = isSlot ? _jsx(SlotView, { block: block }) : Renderer ? _jsx(Renderer, { block: block, section: section, document: document, model: model, context: context, textClassName: cn(blockTextClasses(block)) }) : null;
    return (_jsx("div", { className: cn(blockWrapperClasses(section, block, index, ownLayout)), ...(bridge ? { "data-landing-block": block.id, "data-landing-block-type": block.tipo } : {}), children: _jsx(BlockContext.Provider, { value: block, children: _jsx(BlockBoundary, { fallback: (error) => (SlotPlaceholder ? _jsx(SlotPlaceholder, { block: block, error: error.message || "Falha ao mostrar o elemento" }) : null), children: empty && SlotPlaceholder ? _jsx(SlotPlaceholder, { block: block, error: null }) : content }, bridge?.replayKey?.(block.id) ?? 0) }) }));
}
function GenericSection({ rootProps, paddingClassName, blocks, anchorId }) {
    return (_jsx("section", { ...rootProps, id: anchorId ?? undefined, className: cn("w-full px-4 py-12", paddingClassName), children: blocks }));
}
/** Página inteira a partir do documento. Seções escondidas não aparecem (no editor, viram uma faixa). */
export function LandingDocumentView({ model, view, document, context }) {
    const bridge = useLandingEditorBridge();
    const Page = view.Page;
    const parts = document.secoes
        .map((section, index) => ({ section, node: renderSection(section, index) }))
        .filter((part) => part.node !== null);
    // `data-landing-doc`: escopo do CSS gerado para os tokens do documento (`display: contents`, sem caixa própria).
    return (_jsx("div", { "data-landing-doc": "", style: { display: "contents" }, children: _jsx(Page, { document: document, context: context, parts: parts, children: parts.map((part) => part.node) }) }));
    function renderSection(section, index) {
        if (!section.visivel)
            return bridge ? _jsx(bridge.HiddenSection, { section: section }, section.id) : null;
        const SectionComponent = (view.sections[section.tipo] ?? GenericSection);
        const ownLayout = Boolean(model.secoes[section.tipo]?.arranjoProprio);
        const items = section.blocos.map((block, blockIndex) => ({
            block,
            node: _jsx(BlockView, { block: block, section: section, index: blockIndex, ownLayout: ownLayout, document: document, model: model, view: view, context: context, bridge: bridge }, block.id),
        }));
        const Separator = view.Separator;
        return (_jsxs(Fragment, { children: [Separator && view.separatorBefore?.(section, index, document) && _jsx(Separator, { section: section }), _jsx(SectionComponent, { section: section, document: document, model: model, context: context, rootProps: bridge ? { "data-landing-section": section.id, "data-landing-section-type": section.tipo } : {}, paddingClassName: cn(sectionPaddingClasses(section)), blocks: _jsx("div", { className: cn(sectionLayoutClasses(section)), children: items.map((item) => item.node) }), items: items, anchorId: model.menu || model.secoes[section.tipo]?.menu ? section.id : null })] }, `${section.id}:${bridge?.replayKey?.(section.id) ?? 0}`));
    }
}
/** Itens do menu do topo: as seções visíveis com nome no menu, na ordem da página. */
export function landingNavItems(model, document) {
    return document.secoes.filter((section) => section.visivel && model.secoes[section.tipo]?.menu && section.rotuloMenu).map((section) => ({ id: section.id, label: section.rotuloMenu, href: `#${section.id}` }));
}
