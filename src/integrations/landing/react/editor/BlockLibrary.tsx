"use client"

import type { ComponentType } from "react"
import { AlertTriangle, Code2, Heading, Image, LayoutGrid, LayoutTemplate, Link2, List, LogIn, Menu, Minus, MousePointerClick, Quote, Sparkles, SunMoon, Type, Highlighter } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../react/ui/dialog"
import { addableSectionTypes, createLandingBlock, createLandingSection, sectionInsertIndex } from "../../document/factory"
import type { LandingLibraryIcon } from "../../document/definition"
import { blockAllowedIn, findSection, sectionLabel } from "../../document/rules"
import { useLandingEditor } from "./controller"

/**
 * Biblioteca do editor: "Adicionar" dentro de uma seção (os blocos que cabem nela, no ponto escolhido) ou entre seções
 * (seção livre e as seções de fábrica que saíram da página). O bloco novo entra selecionado e com o painel aberto.
 */

export type LibraryTarget = { kind: "block"; sectionId: string; index: number } | { kind: "section"; index: number } | null

const ICONS: Record<LandingLibraryIcon, ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = {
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
}

function Option({ icon, title, description, warning, onClick }: { icon: LandingLibraryIcon; title: string; description: string; warning?: string; onClick(): void }) {
    const Icon = ICONS[icon] ?? LayoutTemplate
    return (
        <button type="button" onClick={onClick} className="flex items-start gap-3 rounded-md border p-3 text-left transition-colors hover:border-primary hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
            <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{title}</span>
                <span className="text-xs text-muted-foreground">{description}</span>
                {warning && (
                    <span className="mt-1 flex items-start gap-1 text-xs text-foreground">
                        <AlertTriangle aria-hidden className="mt-0.5 size-3 shrink-0 text-warning" />
                        {warning}
                    </span>
                )}
            </span>
        </button>
    )
}

export function BlockLibrary({ target, onClose }: { target: LibraryTarget; onClose(): void }) {
    const editor = useLandingEditor()
    const model = editor.model
    const section = target?.kind === "block" ? findSection(editor.doc, target.sectionId) : null

    const addBlock = (tipo: string) => {
        if (target?.kind !== "block") return
        const block = createLandingBlock(model, tipo)
        if (editor.apply([{ op: "insert-block", secao: target.sectionId, indice: target.index, bloco: block as unknown as Record<string, unknown> }], { label: `Adicionar ${model.blocos[tipo]?.label ?? "elemento"}`, confirm: true })) {
            editor.select({ kind: "block", id: block.id })
            editor.setPanelTab("elemento")
        }
        onClose()
    }
    const addSection = (tipo: string) => {
        if (target?.kind !== "section") return
        const type = model.secoes[tipo]
        const created = type?.nova() ?? createLandingSection(tipo)
        const next = { ...created, blocos: created.blocos.map((block) => ({ ...block })) }
        if (editor.apply([{ op: "insert-section", indice: sectionInsertIndex(model, editor.doc, tipo, target.index), secao: next as unknown as Record<string, unknown> }], { label: `Adicionar a seção ${type?.label ?? ""}`.trim(), confirm: true })) {
            editor.select({ kind: "section", id: next.id })
            editor.setPanelTab("elemento")
        }
        onClose()
    }

    const present = new Set(editor.doc.secoes.flatMap((item) => item.blocos.map((block) => block.tipo)))
    const blocks = section ? Object.values(model.blocos).filter((type) => type.novo && blockAllowedIn(model, section.section.tipo, type.tipo) && !(type.unico && present.has(type.tipo))) : []
    const sections = target?.kind === "section" ? addableSectionTypes(model, editor.doc).map((tipo) => model.secoes[tipo]!) : []

    return (
        <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{target?.kind === "section" ? "Adicionar seção" : "Adicionar elemento"}</DialogTitle>
                    <DialogDescription>{target?.kind === "section" ? "A seção entra neste ponto da página, já selecionada." : section ? `Os elementos que cabem na seção ${sectionLabel(model, section.section)}. O novo entra neste ponto, já selecionado.` : ""}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-2 sm:grid-cols-2">
                    {target?.kind === "block" && blocks.map((type) => <Option key={type.tipo} icon={type.icone} title={type.label} description={type.descricao} warning={type.aviso} onClick={() => addBlock(type.tipo)} />)}
                    {target?.kind === "section" && sections.map((type) => <Option key={type.tipo} icon="cards" title={type.label} description={type.descricao} onClick={() => addSection(type.tipo)} />)}
                </div>
                {target?.kind === "block" && blocks.length === 0 && <p className="text-sm text-muted-foreground">Nenhum elemento novo cabe nesta seção.</p>}
            </DialogContent>
        </Dialog>
    )
}
