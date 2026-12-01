"use client"

import { useState, type ReactNode } from "react"
import { ArrowDown, ArrowUp, Code2, Sparkles, Copy, Eye, EyeOff, Paintbrush, Pencil, Trash2, Wind } from "lucide-react"
import { blockAsSlot, renderedBlockHtml, SlotCodeDialog } from "./SlotCodeDialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../../react/ui/alert-dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../../../react/ui/dropdown-menu"
import { duplicateLandingBlock } from "../../document/factory"
import type { LandingOp } from "../../document/ops"
import { blockAllowedIn, countSessionBlocks, findBlock, findSection, LANDING_NO_SESSION_WARNING, sectionLabel, sectionMovable, sectionRemovable } from "../../document/rules"
import { useLandingEditor } from "./controller"
import { blockHasContent, firstTextField, targetLabel } from "./fields"

/**
 * Ações de um elemento (botão direito na prévia ou "⋯" da seleção): editar, estilo, mover, duplicar e remover — só
 * as que a regra permite. O menu fica FORA do quadro com zoom (no documento do painel), na posição do clique.
 */

export interface ElementMenuTarget {
    blockId?: string
    sectionId?: string
    point: { x: number; y: number }
}

interface Confirmation {
    title: string
    description: string
    ops: LandingOp[]
    label: string
}

export function ElementMenu({ target, onClose, onAskAi }: { target: ElementMenuTarget | null; onClose(): void; onAskAi?(blockId: string, point: { x: number; y: number }): void }) {
    const editor = useLandingEditor()
    const [confirm, setConfirm] = useState<Confirmation | null>(null)
    const [code, setCode] = useState<string | null>(null)
    const doc = editor.doc
    const block = target?.blockId ? findBlock(doc, target.blockId) : null
    const section = target?.sectionId ? findSection(doc, target.sectionId) : null
    const run = (ops: LandingOp[], label: string) => editor.apply(ops, { label, confirm: true })

    const items: ReactNode[] = []
    const lockedIn = (ids: string[]) => ids.map((id) => editor.lockedBy(id)).find(Boolean) ?? null
    if (block && editor.lockedBy(block.block.id)) {
        items.push(
            <p key="travado" className="max-w-64 px-2 py-1.5 text-xs text-muted-foreground">
                {`${editor.lockedBy(block.block.id)} está editando este elemento. As ações voltam quando a edição terminar.`}
            </p>,
        )
    } else if (block) {
        const type = editor.model.blocos[block.block.tipo]
        const text = firstTextField(editor.model, block.block)
        const sameSection = block.section.blocos
        items.push(
            <DropdownMenuItem
                key="editar"
                onSelect={() => {
                    editor.select({ kind: "block", id: block.block.id })
                    editor.setPanelTab("elemento")
                    if (text && !type?.somenteLeitura) editor.startEditing(block.block.id, text)
                }}
            >
                <Pencil aria-hidden />
                Editar
            </DropdownMenuItem>,
        )
        if (onAskAi && editor.abilities.ia && !type?.somenteLeitura && target)
            items.push(
                <DropdownMenuItem key="ia" onSelect={() => onAskAi(block.block.id, target.point)}>
                    <Sparkles aria-hidden />
                    Pedir para a IA alterar este elemento
                </DropdownMenuItem>,
            )
        if (block.block.tipo === "slot")
            items.push(
                <DropdownMenuItem key="codigo" onSelect={() => setCode(block.block.id)}>
                    <Code2 aria-hidden />
                    Editar código
                </DropdownMenuItem>,
            )
        else if (!type?.somenteLeitura && !type?.sessao && blockAllowedIn(editor.model, block.section.tipo, "slot"))
            items.push(
                <DropdownMenuItem
                    key="slot"
                    onSelect={() => {
                        const slot = blockAsSlot(block.block, renderedBlockHtml(block.block.id))
                        if (run([{ op: "replace-block", bloco: slot as unknown as Record<string, unknown> }], "Transformar em slot editável")) setCode(block.block.id)
                    }}
                >
                    <Code2 aria-hidden />
                    Transformar em slot editável
                </DropdownMenuItem>,
            )
        if (type?.estilo)
            items.push(
                <DropdownMenuItem
                    key="estilo"
                    onSelect={() => {
                        editor.select({ kind: "block", id: block.block.id })
                        editor.setPanelTab("estilo")
                    }}
                >
                    <Paintbrush aria-hidden />
                    Estilo do texto
                </DropdownMenuItem>,
            )
        if (editor.model.movimentos)
            items.push(
                <DropdownMenuItem
                    key="movimento"
                    onSelect={() => {
                        editor.select({ kind: "block", id: block.block.id })
                        editor.setPanelTab("movimento")
                    }}
                >
                    <Wind aria-hidden />
                    Movimento…
                </DropdownMenuItem>,
            )
        items.push(<DropdownMenuSeparator key="sep1" />)
        items.push(
            <DropdownMenuItem key="subir" disabled={block.blockIndex === 0} onSelect={() => run([{ op: "move-block", bloco: block.block.id, secao: block.section.id, indice: block.blockIndex - 1 }], "Mover para cima")}>
                <ArrowUp aria-hidden />
                Mover para cima
            </DropdownMenuItem>,
            <DropdownMenuItem key="descer" disabled={block.blockIndex === sameSection.length - 1} onSelect={() => run([{ op: "move-block", bloco: block.block.id, secao: block.section.id, indice: block.blockIndex + 1 }], "Mover para baixo")}>
                <ArrowDown aria-hidden />
                Mover para baixo
            </DropdownMenuItem>,
        )
        if (blockAllowedIn(editor.model, block.section.tipo, block.block.tipo) && !type?.somenteLeitura && !type?.unico)
            items.push(
                <DropdownMenuItem key="duplicar" onSelect={() => run([{ op: "insert-block", secao: block.section.id, indice: block.blockIndex + 1, bloco: duplicateLandingBlock(block.block) as unknown as Record<string, unknown> }], "Duplicar")}>
                    <Copy aria-hidden />
                    Duplicar
                </DropdownMenuItem>,
            )
        items.push(<DropdownMenuSeparator key="sep2" />)
        items.push(
            <DropdownMenuItem
                key="remover"
                className="text-destructive focus:text-destructive"
                onSelect={() => {
                    const ops: LandingOp[] = [{ op: "remove-block", bloco: block.block.id }]
                    const lastSession = type?.sessao && countSessionBlocks(editor.model, doc) === 1
                    if (blockHasContent(block.block) || lastSession)
                        setConfirm({
                            title: "Remover o elemento?",
                            description: `${targetLabel(editor.model, doc, block.block.id)} sai do rascunho. Dá para desfazer (Ctrl+Z) enquanto o editor estiver aberto.${lastSession ? ` ${LANDING_NO_SESSION_WARNING}` : ""}`,
                            ops,
                            label: "Remover elemento",
                        })
                    else run(ops, "Remover elemento")
                }}
            >
                <Trash2 aria-hidden />
                Remover
            </DropdownMenuItem>,
        )
    } else if (section) {
        const type = editor.model.secoes[section.section.tipo]
        const movable = sectionMovable(editor.model, section.section)
        const neighbor = (delta: number) => {
            const other = doc.secoes[section.index + delta]
            return Boolean(other) && sectionMovable(editor.model, other)
        }
        const name = sectionLabel(editor.model, section.section)
        const sectionLock = lockedIn(section.section.blocos.map((item) => item.id))
        items.push(
            <DropdownMenuItem
                key="editar"
                onSelect={() => {
                    editor.select({ kind: "section", id: section.section.id })
                    editor.setPanelTab("elemento")
                }}
            >
                <Pencil aria-hidden />
                Editar seção
            </DropdownMenuItem>,
        )
        if (editor.model.movimentos)
            items.push(
                <DropdownMenuItem
                    key="movimento"
                    onSelect={() => {
                        editor.select({ kind: "section", id: section.section.id })
                        editor.setPanelTab("movimento")
                    }}
                >
                    <Wind aria-hidden />
                    Movimento…
                </DropdownMenuItem>,
            )
        if (!type?.obrigatoria)
            items.push(
                <DropdownMenuItem key="visivel" onSelect={() => run([{ op: "set-section", secao: section.section.id, campo: "visivel", valor: !section.section.visivel }], section.section.visivel ? "Esconder seção" : "Mostrar seção")}>
                    {section.section.visivel ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                    {section.section.visivel ? "Esconder seção" : "Mostrar seção"}
                </DropdownMenuItem>,
            )
        if (sectionLock)
            items.push(
                <p key="travada" className="max-w-64 px-2 py-1.5 text-xs text-muted-foreground">
                    {`${sectionLock} está editando um elemento desta seção: mover e remover a seção ficam indisponíveis até a edição terminar.`}
                </p>,
            )
        else if (movable)
            items.push(
                <DropdownMenuItem key="subir" disabled={!neighbor(-1)} onSelect={() => run([{ op: "move-section", secao: section.section.id, indice: section.index - 1 }], "Mover seção")}>
                    <ArrowUp aria-hidden />
                    Mover para cima
                </DropdownMenuItem>,
                <DropdownMenuItem key="descer" disabled={!neighbor(1)} onSelect={() => run([{ op: "move-section", secao: section.section.id, indice: section.index + 1 }], "Mover seção")}>
                    <ArrowDown aria-hidden />
                    Mover para baixo
                </DropdownMenuItem>,
            )
        if (sectionLock) {
            // Sem mover nem remover enquanto houver trava (explicado acima).
        } else if (sectionRemovable(editor.model, section.section)) {
            const sessions = section.section.blocos.filter((item) => editor.model.blocos[item.tipo]?.sessao).length
            const lastSession = sessions > 0 && countSessionBlocks(editor.model, doc) === sessions
            items.push(
                <DropdownMenuSeparator key="sep" />,
                <DropdownMenuItem
                    key="remover"
                    className="text-destructive focus:text-destructive"
                    onSelect={() =>
                        setConfirm({
                            title: `Remover a seção ${name}?`,
                            description: `A seção e os ${section.section.blocos.length} elementos dela saem do rascunho. Dá para desfazer (Ctrl+Z) enquanto o editor estiver aberto.${lastSession ? ` ${LANDING_NO_SESSION_WARNING}` : ""}`,
                            ops: [{ op: "remove-section", secao: section.section.id }],
                            label: "Remover seção",
                        })
                    }
                >
                    <Trash2 aria-hidden />
                    Remover seção
                </DropdownMenuItem>,
            )
        } else items.push(<DropdownMenuSeparator key="sep" />, <p key="obrigatoria" className="px-2 py-1.5 text-xs text-muted-foreground">Seção obrigatória: não pode ser removida.</p>)
    }

    return (
        <>
            <DropdownMenu open={Boolean(target && (block || section))} onOpenChange={(open) => !open && onClose()} modal={false}>
                <DropdownMenuTrigger asChild>
                    <span aria-hidden className="pointer-events-none fixed size-px" style={{ left: target?.point.x ?? 0, top: target?.point.y ?? 0 }} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-52" aria-label="Ações do elemento">
                    {items}
                </DropdownMenuContent>
            </DropdownMenu>
            <SlotCodeDialog blockId={code} onClose={() => setCode(null)} />
            <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
                        <AlertDialogDescription>{confirm?.description}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                if (confirm) run(confirm.ops, confirm.label)
                                setConfirm(null)
                            }}
                        >
                            Remover
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
