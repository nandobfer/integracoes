"use client"

import { useEffect, useId, useState } from "react"
import { AlertTriangle, Code2 } from "lucide-react"
import { Button } from "../../../../react/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../react/ui/dialog"
import { Input } from "../../../../react/ui/input"
import { Label } from "../../../../react/ui/label"
import { Textarea } from "../../../../react/ui/textarea"
import { htmlClassNames } from "../../document/classes"
import { LANDING_SLOT_HTML_MAX } from "../../document/library"
import { emptyResponsive, emptyTextStyle } from "../../document/tokens"
import { findBlock } from "../../document/rules"
import type { LandingBlock } from "../../document/definition"
import { useLandingEditor } from "./controller"

/**
 * "Editar código" de um slot: HTML com classes do Tailwind numa caixa monoespaçada. O servidor sanitiza ao salvar e
 * recusa o que for proibido (script, on…, iframe, javascript:…), com o motivo; classes que não geram estilo aparecem
 * como aviso (a prévia recompila o CSS sozinha).
 */
export function SlotCodeDialog({ blockId, onClose }: { blockId: string | null; onClose(): void }) {
    const editor = useLandingEditor()
    const found = blockId ? findBlock(editor.doc, blockId) : null
    const nameId = useId()
    const codeId = useId()
    const [nome, setNome] = useState("")
    const [html, setHtml] = useState("")
    useEffect(() => {
        if (found) {
            setNome(String(found.block.conteudo.nome ?? ""))
            setHtml(String(found.block.conteudo.html ?? ""))
        }
        // Só ao abrir: depois o texto é da pessoa.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [blockId])
    const invalid = htmlClassNames(html).filter((name) => editor.invalidClasses.includes(name))
    const save = () => {
        if (!found) return
        const ok = editor.apply(
            [
                { op: "set-field", bloco: found.block.id, campo: "nome", valor: nome.trim() || "Slot" },
                { op: "set-field", bloco: found.block.id, campo: "html", valor: html },
            ],
            { label: "Editar código do slot", confirm: true },
        )
        if (ok) onClose()
    }
    return (
        <Dialog open={Boolean(found)} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Code2 aria-hidden className="size-5" />
                        Editar código
                    </DialogTitle>
                    <DialogDescription>HTML com classes do Tailwind, desenhado no servidor (os buscadores leem). Scripts, eventos (on…), iframes e links javascript: não são aceitos.</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor={nameId}>Nome do slot</Label>
                        <Input id={nameId} value={nome} maxLength={60} onChange={(event) => setNome(event.target.value)} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor={codeId}>Código</Label>
                        <Textarea id={codeId} value={html} rows={16} spellCheck={false} maxLength={LANDING_SLOT_HTML_MAX} className="font-mono text-xs" aria-describedby={`${codeId}-info`} onChange={(event) => setHtml(event.target.value)} />
                        <p id={`${codeId}-info`} className="flex justify-between gap-2 text-xs text-muted-foreground">
                            <span>Vazio: o slot não aparece para quem visita.</span>
                            <span className="tabular-nums">
                                {html.length}/{LANDING_SLOT_HTML_MAX}
                            </span>
                        </p>
                    </div>
                    {invalid.length > 0 && (
                        <p role="status" className="flex gap-2 rounded-md bg-warning/15 px-3 py-2 text-xs">
                            <AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                            <span>Classes que não geram estilo: {invalid.join(" ")}. Confira a escrita.</span>
                        </p>
                    )}
                </div>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Cancelar
                    </Button>
                    <Button type="button" onClick={save}>
                        Salvar código
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

/** HTML do bloco como está desenhado na prévia, sem a marcação do editor (ponto de partida do slot). */
export function renderedBlockHtml(blockId: string): string {
    const frame = document.querySelector<HTMLIFrameElement>('[data-testid="landing-preview-frame"]')
    const wrapper = frame?.contentDocument?.querySelector(`[data-landing-block="${CSS.escape(blockId)}"]`)
    if (!wrapper) return ""
    const clone = wrapper.cloneNode(true) as Element
    for (const element of [clone, ...clone.querySelectorAll("*")]) {
        for (const attribute of [...element.attributes]) if (attribute.name.startsWith("data-landing") || attribute.name === "contenteditable" || attribute.name.startsWith("data-state") || attribute.name === "style") element.removeAttribute(attribute.name)
    }
    return clone.innerHTML.trim()
}

/** Slot com o HTML atual do bloco (mesmo id e lugar). */
export function blockAsSlot(block: LandingBlock, html: string): LandingBlock {
    return { id: block.id, tipo: "slot", origem: block.origem === "ia" ? "ia" : "pessoa", conteudo: { nome: "Slot editável", html }, estilo: emptyTextStyle(), espacamento: block.espacamento, colunas: block.colunas ?? emptyResponsive() }
}
