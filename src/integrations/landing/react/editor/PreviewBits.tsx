"use client"

import { Code2, EyeOff } from "lucide-react"
import type { LandingBlock, LandingSection } from "../../document/definition"
import { sectionLabel } from "../../document/rules"
import { useLandingEditor } from "./controller"

/** Marcações da prévia que só existem no editor (o visitante nunca as vê). */

/** Seção escondida: uma faixa no lugar dela, com "Mostrar". */
export function HiddenSectionBar({ section }: { section: LandingSection }) {
    const editor = useLandingEditor()
    return (
        <div data-landing-ui data-landing-section={section.id} className="flex items-center justify-between gap-3 border-y border-dashed border-border bg-muted/60 px-6 py-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
                <EyeOff aria-hidden className="size-4" />
                Seção escondida: {sectionLabel(editor.model, section)} (quem visita não a vê)
            </span>
            {editor.canEdit && (
                <button type="button" className="rounded-sm border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:bg-muted" onClick={() => editor.apply([{ op: "set-section", secao: section.id, campo: "visivel", valor: true }], { label: "Mostrar seção", confirm: true })}>
                    Mostrar
                </button>
            )}
        </div>
    )
}

/** Slot vazio ou com erro: área marcada (só no editor), com o estado escrito. */
export function SlotPlaceholder({ block, error }: { block: LandingBlock; error: string | null }) {
    const name = String(block.conteudo.nome ?? "Slot")
    return (
        <div className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-sm border-2 border-dashed px-4 py-6 text-center text-sm ${error ? "border-destructive/60 bg-destructive/5 text-destructive" : "border-primary/40 bg-primary/5 text-muted-foreground"}`}>
            <Code2 aria-hidden className="size-5" />
            <strong className="font-semibold">{`Slot "${name}" · ${error ? "com erro" : "vazio"}`}</strong>
            <span>{error ? `Não aparece para quem visita até ser corrigido: ${error}` : 'Não aparece para quem visita. Use "Editar código" para preencher.'}</span>
        </div>
    )
}
