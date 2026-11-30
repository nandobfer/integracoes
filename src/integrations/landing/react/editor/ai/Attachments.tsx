"use client"

import { useId, useState } from "react"
import { Paperclip, X } from "lucide-react"
import { apiErrorMessage } from "../../../../../react/runtime"
import { Button } from "../../../../../react/ui/button"
import { LANDING_AI_MAX_ATTACHMENTS } from "../../../editor-contract"
import { landingEditorApi } from "../api"

/**
 * Anexos de um pedido à IA: imagens (PNG, JPEG, WebP, GIF até 10 MB), PDF (até 20 MB), TXT, Markdown e CSV (até 1 MB)
 * e DOCX/ODT (viram PDF). No máximo 5. O servidor recusa tipo e tamanho fora disso antes de gravar.
 */

export interface LandingAttachment {
    id: string
    nome: string
}

export const LANDING_ATTACHMENT_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain,text/markdown,text/csv,.md,.csv,.txt,.docx,.odt"

export function Attachments({ value, onChange, disabled }: { value: LandingAttachment[]; onChange(next: LandingAttachment[]): void; disabled?: boolean }) {
    const id = useId()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const full = value.length >= LANDING_AI_MAX_ATTACHMENTS
    const upload = async (files: FileList | null) => {
        if (!files?.length) return
        setError(null)
        const room = LANDING_AI_MAX_ATTACHMENTS - value.length
        if (files.length > room) {
            setError(`Envie no máximo ${LANDING_AI_MAX_ATTACHMENTS} anexos por pedido.`)
            return
        }
        setBusy(true)
        const added: LandingAttachment[] = []
        try {
            for (const file of Array.from(files)) {
                const result = await landingEditorApi.upload(file, "anexo")
                added.push({ id: result.id, nome: result.nome })
            }
        } catch (failure) {
            setError(apiErrorMessage(failure, "Não foi possível enviar o anexo."))
        } finally {
            setBusy(false)
            if (added.length) onChange([...value, ...added])
        }
    }
    return (
        <div className="flex flex-col gap-1.5">
            {value.length > 0 && (
                <ul className="flex flex-wrap gap-1.5" aria-label="Anexos">
                    {value.map((file) => (
                        <li key={file.id} className="inline-flex max-w-full items-center gap-1 rounded-md border bg-muted/50 px-2 py-0.5 text-xs">
                            <Paperclip aria-hidden className="size-3 shrink-0" />
                            <span className="truncate">{file.nome}</span>
                            <button type="button" className="rounded-sm hover:text-destructive" aria-label={`Remover ${file.nome}`} disabled={disabled} onClick={() => onChange(value.filter((item) => item.id !== file.id))}>
                                <X aria-hidden className="size-3" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <div className="flex items-center gap-2">
                <Button type="button" size="sm" variant="outline" disabled={disabled || busy || full} onClick={() => document.getElementById(id)?.click()} aria-describedby={`${id}-info`}>
                    <Paperclip aria-hidden />
                    {busy ? "Enviando…" : "Anexar"}
                </Button>
                <input id={id} type="file" multiple accept={LANDING_ATTACHMENT_ACCEPT} className="sr-only" tabIndex={-1} aria-label="Anexar arquivos" onChange={(event) => {
                    void upload(event.target.files)
                    event.target.value = ""
                }} />
                <span id={`${id}-info`} className={`text-xs ${error ? "text-destructive" : "text-muted-foreground"}`} role={error ? "alert" : undefined}>
                    {error ?? (full ? "Limite de 5 anexos." : "Imagem, PDF, texto, DOCX ou ODT")}
                </span>
            </div>
        </div>
    )
}
