"use client"

import { createContext, useContext, useId, useState } from "react"
import { Loader2, Sparkles, X } from "lucide-react"
import { Button } from "../../../../../react/ui/button"
import { Label } from "../../../../../react/ui/label"
import { Popover, PopoverAnchor, PopoverContent } from "../../../../../react/ui/popover"
import { Textarea } from "../../../../../react/ui/textarea"
import { blockLabel } from "../../../document/rules"
import { LANDING_AI_REQUEST_MAX } from "../../../editor-contract"
import { useLandingEditor } from "../controller"
import { Attachments, type LandingAttachment } from "./Attachments"
import { isWorking, type useLandingAi } from "./useLandingAi"

/** Estado dos agentes compartilhado pelo editor (um só `useLandingAi` por tela). */
export const LandingAiContext = createContext<ReturnType<typeof useLandingAi> | null>(null)
export const useLandingAiContext = () => useContext(LandingAiContext)

export interface BlockAiTarget {
    blockId: string
    point: { x: number; y: number }
    /** Pedido já preenchido ("Tentar de novo" depois de um erro). */
    pedido?: string
}

/**
 * "Pedir para a IA alterar este elemento": popover com o nome do elemento, "Descreva o que deve mudar", anexos e
 * "Gerar". A IA trava o elemento enquanto trabalha; a proposta aparece na prévia com "Aplicar" e "Descartar".
 */
export function BlockAiPopover({ target, onClose }: { target: BlockAiTarget | null; onClose(): void }) {
    const editor = useLandingEditor()
    const ai = useLandingAiContext()
    const id = useId()
    const [pedido, setPedido] = useState("")
    const [anexos, setAnexos] = useState<LandingAttachment[]>([])
    const [error, setError] = useState<string | null>(null)
    // Novo alvo com pedido ("Tentar de novo"): o campo abre preenchido.
    const [seen, setSeen] = useState(target)
    if (target !== seen) {
        setSeen(target)
        if (target?.pedido) setPedido(target.pedido)
    }
    const availability = ai?.data?.bloco
    const blocked = !availability?.disponivel ? (availability?.motivo ?? "Carregando os agentes…") : ai?.blockProposal && isWorking(ai.blockProposal) ? "A IA já está trabalhando em outro pedido seu. Aguarde ou descarte." : null
    const close = () => {
        setPedido("")
        setAnexos([])
        setError(null)
        onClose()
    }
    const submit = async () => {
        if (!target || !ai) return
        if (pedido.trim().length < 3) {
            setError("Descreva o que deve mudar.")
            return
        }
        const result = await ai.requestBlock(target.blockId, pedido.trim(), anexos.map((file) => file.id))
        if (result) close()
    }
    return (
        <Popover open={target !== null} onOpenChange={(open) => !open && close()}>
            <PopoverAnchor asChild>
                <span aria-hidden className="pointer-events-none fixed size-px" style={{ left: target?.point.x ?? 0, top: target?.point.y ?? 0 }} />
            </PopoverAnchor>
            <PopoverContent className="w-96 max-w-[calc(100vw-2rem)]" align="start" onOpenAutoFocus={(event) => event.preventDefault()}>
                <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="flex items-center gap-1.5 text-sm font-semibold">
                                <Sparkles aria-hidden className="size-4 text-primary" />
                                Pedir para a IA
                            </p>
                            <p className="text-xs text-muted-foreground">{target ? blockLabel(editor.model, editor.doc, target.blockId) : ""}</p>
                        </div>
                        <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Fechar" onClick={close}>
                            <X aria-hidden />
                        </Button>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor={id}>Descreva o que deve mudar</Label>
                        <Textarea
                            id={id}
                            autoFocus
                            rows={4}
                            value={pedido}
                            maxLength={LANDING_AI_REQUEST_MAX}
                            disabled={Boolean(blocked) || ai?.busy}
                            aria-invalid={Boolean(error)}
                            aria-describedby={`${id}-info`}
                            onChange={(event) => {
                                setPedido(event.target.value)
                                setError(null)
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void submit()
                            }}
                        />
                        <p id={`${id}-info`} className={`text-xs ${error || blocked ? "text-destructive" : "text-muted-foreground"}`}>
                            {error ?? blocked ?? "Ex.: deixe o título mais curto e acolhedor. Ctrl+Enter gera."}
                        </p>
                    </div>
                    <Attachments value={anexos} onChange={setAnexos} disabled={Boolean(blocked)} />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={close}>
                            Cancelar
                        </Button>
                        <Button type="button" size="sm" disabled={Boolean(blocked) || ai?.busy} onClick={() => void submit()}>
                            {ai?.busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Sparkles aria-hidden />}
                            Gerar
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    )
}
