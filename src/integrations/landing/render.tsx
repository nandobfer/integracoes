"use client"

import { Component, createContext, Fragment, useContext, useLayoutEffect, useRef, type ComponentType, type ElementType, type ErrorInfo, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react"
import { blockTextClasses, blockWrapperClasses, sectionLayoutClasses, sectionPaddingClasses } from "./document/classes"
import { emptyBlockMotion, emptyPageMotion, emptySectionMotion, LANDING_SLOT_TYPE, type LandingBlock, type LandingBlockMotion, type LandingDocument, type LandingKitModel, type LandingPageMotion, type LandingSection, type LandingSectionMotion } from "./document/definition"
export { landingVisibleHref } from "./document/rules"
export { landingSizeClassName } from "./document/classes"
export { sizeClasses } from "./document/tokens"
import { cn } from "../../react/lib/utils"

/**
 * Renderizador do documento por blocos (`/landing/render`): o MESMO na página pública (HTML do servidor, indexável) e
 * na prévia do editor. O visual vem do kit do app (`LandingKitView`): a página, cada tipo de seção e cada tipo de
 * bloco. Fora do editor não há marcação extra; dentro dele, a ponte do editor (`LandingEditorBridgeContext`) marca
 * seções, blocos e campos (`data-landing-*`) e transforma o texto clicado em edição no próprio lugar.
 */

export interface LandingBlockRenderProps<X = unknown> {
    block: LandingBlock
    section: LandingSection
    document: LandingDocument
    model: LandingKitModel
    /** Contexto do app (ex.: sessão e logos). */
    context: X
    /** Classes do estilo de texto escolhido no editor (aplique no texto principal; vazias = o do componente). */
    textClassName: string
}

export interface LandingSectionRenderProps<X = unknown> {
    section: LandingSection
    document: LandingDocument
    model: LandingKitModel
    context: X
    /** Atributos da raiz da seção (marcação do editor). Espalhe no elemento raiz. */
    rootProps: HTMLAttributes<HTMLElement> & Record<`data-${string}`, string | undefined>
    /** Respiro de cima/baixo escolhido no editor (vazio = o do componente). Aplique na raiz depois das suas classes. */
    paddingClassName: string
    /** Blocos já no arranjo da seção (pilha ou grade). */
    blocks: ReactNode
    /** Blocos um a um, para seções que posicionam cada um (topo, rodapé). */
    items: { block: LandingBlock; node: ReactNode }[]
    /** Âncora da seção no menu (`id`): toda seção, com o menu do kit; senão, só as que têm nome no menu. */
    anchorId: string | null
}

/** Movimento da página com os padrões (`null` = padrão do componente). */
export const landingPageMotion = (document: LandingDocument): LandingPageMotion => ({ ...emptyPageMotion(), ...document.movimento })
export const landingSectionMotion = (section: LandingSection): LandingSectionMotion => ({ ...emptySectionMotion(), ...section.movimento })
export const landingBlockMotion = (block: LandingBlock): LandingBlockMotion => ({ ...emptyBlockMotion(), ...block.movimento })
/** As animações da página estão ligadas? (só `false` desliga). */
export const landingMotionEnabled = (document: LandingDocument) => document.movimento?.ativo !== false

export interface LandingPageRenderProps<X = unknown> {
    document: LandingDocument
    context: X
    /** Todas as seções, na ordem. */
    children: ReactNode
    /** As mesmas seções uma a uma (ex.: topo e rodapé fora do `<main>`). */
    parts: { section: LandingSection; node: ReactNode }[]
}

/** Visual do kit do app (cliente). Seção sem componente usa a seção genérica; bloco sem componente não aparece. */
export interface LandingKitView<X = unknown> {
    Page: ComponentType<LandingPageRenderProps<X>>
    sections: Readonly<Record<string, ComponentType<LandingSectionRenderProps<X>>>>
    blocks: Readonly<Record<string, ComponentType<LandingBlockRenderProps<X>>>>
    /** Divisória desenhada ANTES de uma seção (ex.: filete duplo entre as seções do meio). */
    Separator?: ComponentType<{ section: LandingSection }>
    separatorBefore?(section: LandingSection, index: number, document: LandingDocument): boolean
}

export function defineLandingView<X>(view: LandingKitView<X>): LandingKitView<X> {
    return view
}

// ── Ponte do editor ───────────────────────────────────────────────────────────

export interface LandingEditorBridge {
    /** O campo está em edição no próprio lugar? */
    isEditing(blockId: string, field: string): boolean
    onFieldInput(blockId: string, field: string, text: string): void
    /** Enter (ou saída do campo): confirma. */
    onFieldCommit(blockId: string, field: string, text: string): void
    /** Esc: cancela e volta ao texto anterior. */
    onFieldCancel(blockId: string, field: string): void
    /** Seção escondida: o editor mostra uma faixa no lugar (o visitante não a vê). */
    HiddenSection: ComponentType<{ section: LandingSection }>
    /** Slot vazio ou com erro: área marcada, só no editor. */
    SlotPlaceholder: ComponentType<{ block: LandingBlock; error: string | null }>
    /** Muda quando o editor pede "Tocar de novo" num bloco ou seção: o elemento remonta e a animação toca outra vez. */
    replayKey?(id: string): number
}

export const LandingEditorBridgeContext = createContext<LandingEditorBridge | null>(null)
export const useLandingEditorBridge = () => useContext(LandingEditorBridgeContext)

const BlockContext = createContext<LandingBlock | null>(null)
/** Bloco sendo renderizado (para `LandingText`). */
export const useLandingBlock = () => useContext(BlockContext)

// ── Texto editável no próprio lugar ─────────────────────────────────────────

export interface LandingTextProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
    as?: ElementType
    /** Caminho do campo dentro do conteúdo do bloco (`titulo`, `itens.#id.texto`). */
    field: string
    value: string
}

function EditableText({ as: Tag = "span", field, value, blockId, bridge, ...rest }: LandingTextProps & { blockId: string; bridge: LandingEditorBridge }) {
    const ref = useRef<HTMLElement>(null)
    useLayoutEffect(() => {
        const element = ref.current
        if (!element) return
        element.textContent = value
        element.focus()
        const range = element.ownerDocument.createRange()
        range.selectNodeContents(element)
        const selection = element.ownerDocument.defaultView?.getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
        // Só ao abrir a edição: depois o texto é da pessoa (sem pular o cursor a cada tecla).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    const text = () => (ref.current?.textContent ?? "").replace(/\u00a0/g, " ")
    const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === "Escape") {
            event.preventDefault()
            bridge.onFieldCancel(blockId, field)
        } else if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault()
            bridge.onFieldCommit(blockId, field, text())
        }
    }
    return (
        <Tag
            {...rest}
            ref={ref}
            data-landing-field={field}
            data-landing-editing=""
            contentEditable="plaintext-only"
            suppressContentEditableWarning
            spellCheck
            role="textbox"
            aria-label="Editar texto"
            onInput={() => bridge.onFieldInput(blockId, field, text())}
            onKeyDown={onKeyDown}
            onBlur={() => bridge.onFieldCommit(blockId, field, text())}
        />
    )
}

/** Texto de um campo do bloco: na página, só o texto; no editor, marcado e editável no próprio lugar. */
export function LandingText({ as: Tag = "span", field, value, ...rest }: LandingTextProps) {
    const bridge = useLandingEditorBridge()
    const block = useLandingBlock()
    if (bridge && block && bridge.isEditing(block.id, field)) return <EditableText as={Tag} field={field} value={value} blockId={block.id} bridge={bridge} {...rest} />
    return (
        <Tag {...rest} {...(bridge ? { "data-landing-field": field } : {})}>
            {value}
        </Tag>
    )
}

// ── Falha de um bloco não derruba a página ────────────────────────────────────

class BlockBoundary extends Component<{ fallback: (error: Error) => ReactNode; children: ReactNode }, { error: Error | null }> {
    state: { error: Error | null } = { error: null }
    static getDerivedStateFromError(error: Error) {
        return { error }
    }
    componentDidCatch(_error: Error, _info: ErrorInfo) {
        // A página continua: o bloco some (visitante) ou mostra o erro (editor).
    }
    render() {
        return this.state.error ? this.props.fallback(this.state.error) : this.props.children
    }
}

// ── Slot de código ────────────────────────────────────────────────────────────

/** HTML do slot (já sanitizado no servidor). Vazio: nada para o visitante. */
function SlotView({ block }: { block: LandingBlock }) {
    const html = typeof block.conteudo.html === "string" ? block.conteudo.html : ""
    return <div data-landing-slot={String(block.conteudo.nome ?? "")} dangerouslySetInnerHTML={{ __html: html }} />
}

export const slotIsEmpty = (block: LandingBlock) => typeof block.conteudo.html !== "string" || !block.conteudo.html.replace(/<[^>]*>/g, "").trim() && !/<(img|svg|hr|video|picture)\b/i.test(block.conteudo.html)

// ── Documento ────────────────────────────────────────────────────────────────

function BlockView<X>({ block, section, index, ownLayout, document, model, view, context, bridge }: { block: LandingBlock; section: LandingSection; index: number; ownLayout: boolean; document: LandingDocument; model: LandingKitModel; view: LandingKitView<X>; context: X; bridge: LandingEditorBridge | null }) {
    const isSlot = block.tipo === LANDING_SLOT_TYPE
    const empty = isSlot && slotIsEmpty(block)
    if (empty && !bridge) return null
    const Renderer = view.blocks[block.tipo]
    if (!Renderer && !isSlot) return null
    const SlotPlaceholder = bridge?.SlotPlaceholder
    const content = isSlot ? <SlotView block={block} /> : Renderer ? <Renderer block={block} section={section} document={document} model={model} context={context} textClassName={cn(blockTextClasses(block))} /> : null
    return (
        <div className={cn(blockWrapperClasses(section, block, index, ownLayout))} {...(bridge ? { "data-landing-block": block.id, "data-landing-block-type": block.tipo } : {})}>
            <BlockContext.Provider value={block}>
                <BlockBoundary key={bridge?.replayKey?.(block.id) ?? 0} fallback={(error) => (SlotPlaceholder ? <SlotPlaceholder block={block} error={error.message || "Falha ao mostrar o elemento"} /> : null)}>
                    {empty && SlotPlaceholder ? <SlotPlaceholder block={block} error={null} /> : content}
                </BlockBoundary>
            </BlockContext.Provider>
        </div>
    )
}

function GenericSection<X>({ rootProps, paddingClassName, blocks, anchorId }: LandingSectionRenderProps<X>) {
    return (
        <section {...rootProps} id={anchorId ?? undefined} className={cn("w-full px-4 py-12", paddingClassName)}>
            {blocks}
        </section>
    )
}

export interface LandingDocumentViewProps<X> {
    model: LandingKitModel
    view: LandingKitView<X>
    document: LandingDocument
    context: X
}

/** Página inteira a partir do documento. Seções escondidas não aparecem (no editor, viram uma faixa). */
export function LandingDocumentView<X>({ model, view, document, context }: LandingDocumentViewProps<X>) {
    const bridge = useLandingEditorBridge()
    const Page = view.Page
    const parts = document.secoes
        .map((section, index) => ({ section, node: renderSection(section, index) }))
        .filter((part): part is { section: LandingSection; node: ReactNode } => part.node !== null)
    // `data-landing-doc`: escopo do CSS gerado para os tokens do documento (`display: contents`, sem caixa própria).
    return (
        <div data-landing-doc="" style={{ display: "contents" }}>
            <Page document={document} context={context} parts={parts}>
                {parts.map((part) => part.node)}
            </Page>
        </div>
    )

    function renderSection(section: LandingSection, index: number): ReactNode {
                if (!section.visivel) return bridge ? <bridge.HiddenSection key={section.id} section={section} /> : null
                const SectionComponent = (view.sections[section.tipo] ?? GenericSection) as ComponentType<LandingSectionRenderProps<X>>
                const ownLayout = Boolean(model.secoes[section.tipo]?.arranjoProprio)
                const items = section.blocos.map((block, blockIndex) => ({
                    block,
                    node: <BlockView key={block.id} block={block} section={section} index={blockIndex} ownLayout={ownLayout} document={document} model={model} view={view} context={context} bridge={bridge} />,
                }))
                const Separator = view.Separator
                return (
                    <Fragment key={`${section.id}:${bridge?.replayKey?.(section.id) ?? 0}`}>
                        {Separator && view.separatorBefore?.(section, index, document) && <Separator section={section} />}
                        <SectionComponent
                            section={section}
                            document={document}
                            model={model}
                            context={context}
                            rootProps={bridge ? { "data-landing-section": section.id, "data-landing-section-type": section.tipo } : {}}
                            paddingClassName={cn(sectionPaddingClasses(section))}
                            blocks={<div className={cn(sectionLayoutClasses(section))}>{items.map((item) => item.node)}</div>}
                            items={items}
                            anchorId={model.menu || model.secoes[section.tipo]?.menu ? section.id : null}
                        />
                    </Fragment>
                )
    }
}

/** Itens do menu do topo: as seções visíveis com nome no menu, na ordem da página. */
export function landingNavItems(model: LandingKitModel, document: LandingDocument): { id: string; label: string; href: string }[] {
    return document.secoes.filter((section) => section.visivel && model.secoes[section.tipo]?.menu && section.rotuloMenu).map((section) => ({ id: section.id, label: section.rotuloMenu!, href: `#${section.id}` }))
}
