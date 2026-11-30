"use client"

import { useEffect, useId, useState } from "react"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { Button } from "../../../../react/ui/button"
import { Input } from "../../../../react/ui/input"
import { Label } from "../../../../react/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../react/ui/select"
import { Switch } from "../../../../react/ui/switch"
import { Textarea } from "../../../../react/ui/textarea"
import type { LandingBlock, LandingFieldDef } from "../../document/definition"
import { readLandingPath, type LandingOp } from "../../document/ops"
import { useLandingEditor } from "./controller"
import { landingEditorApi } from "./api"
import { apiErrorMessage } from "../../../../react/runtime"

/**
 * Campos do painel auxiliar a partir dos `fields` do tipo de bloco (as MESMAS regras da publicação: o que o schema
 * recusaria não entra no rascunho e o motivo aparece embaixo do campo).
 */

const NONE = "__nenhum__"

function read(block: LandingBlock, path: string): unknown {
    try {
        return readLandingPath(block.conteudo, path)
    } catch {
        return undefined
    }
}

/** Texto com estado local: digitar não pula o cursor; só o válido entra no rascunho. */
function TextField({ def, value, disabled, onCommit, check }: { def: Extract<LandingFieldDef, { kind: "texto" | "url" }>; value: string; disabled: boolean; onCommit(value: string, final: boolean): boolean; check(value: string): string | null }) {
    const id = useId()
    const [local, setLocal] = useState(value)
    const [focused, setFocused] = useState(false)
    const [error, setError] = useState<string | null>(null)
    useEffect(() => {
        if (!focused) setLocal(value)
    }, [value, focused])
    const multiline = def.kind === "texto" && def.multilinha
    const change = (next: string) => {
        setLocal(next)
        const problem = check(next)
        setError(problem)
        if (!problem) onCommit(next, false)
    }
    const common = {
        id,
        value: local,
        disabled,
        maxLength: def.max + 50,
        "aria-invalid": Boolean(error) || undefined,
        "aria-describedby": `${id}-info`,
        onFocus: () => setFocused(true),
        onBlur: () => {
            setFocused(false)
            if (!check(local)) onCommit(local, true)
            else {
                setLocal(value)
                setError(null)
            }
        },
    }
    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={id}>{def.label}</Label>
            {multiline ? <Textarea {...common} rows={3} onChange={(event) => change(event.target.value)} /> : <Input {...common} onChange={(event) => change(event.target.value)} />}
            <p id={`${id}-info`} className={`flex justify-between gap-2 text-xs ${error ? "text-destructive" : "text-muted-foreground"}`}>
                <span>{error ?? ""}</span>
                <span className="tabular-nums">
                    {local.trim().length}/{def.max}
                </span>
            </p>
        </div>
    )
}

/** Envio de imagem (PNG, JPEG, WebP ou GIF até 10 MB) para o armazenamento do app. */
function ImageUpload({ disabled, onUploaded }: { disabled: boolean; onUploaded(url: string): void }) {
    const id = useId()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const upload = async (file: File | undefined) => {
        if (!file) return
        setBusy(true)
        setError(null)
        try {
            const result = await landingEditorApi.upload(file, "imagem")
            if (result.url) onUploaded(result.url)
        } catch (failure) {
            setError(apiErrorMessage(failure, "Não foi possível enviar a imagem."))
        } finally {
            setBusy(false)
        }
    }
    return (
        <div className="flex flex-col gap-1">
            <Label htmlFor={id}>Enviar imagem</Label>
            <Input id={id} type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={disabled || busy} aria-describedby={`${id}-info`} onChange={(event) => void upload(event.target.files?.[0])} />
            <p id={`${id}-info`} className={`text-xs ${error ? "text-destructive" : "text-muted-foreground"}`}>
                {busy ? "Enviando…" : (error ?? "PNG, JPEG, WebP ou GIF, até 10 MB.")}
            </p>
        </div>
    )
}

export function FieldEditor({ block, def, base, disabled }: { block: LandingBlock; def: LandingFieldDef; base: string; disabled: boolean }) {
    const editor = useLandingEditor()
    const id = useId()
    const path = base ? `${base}.${def.path}` : def.path
    const value = read(block, path)
    const op = (valor: unknown): LandingOp => ({ op: "set-field", bloco: block.id, campo: path, valor })
    const label = `Editar ${def.label.toLowerCase()}`
    const set = (valor: unknown, options: { key?: boolean; confirm?: boolean } = {}) => editor.apply([op(valor)], { label, key: options.key ? `painel:${block.id}:${path}` : null, confirm: options.confirm ?? true })

    switch (def.kind) {
        case "texto":
        case "url":
            return <TextField def={def} value={typeof value === "string" ? value : ""} disabled={disabled} check={(next) => editor.check([op(next)])} onCommit={(next, final) => set(next, { key: true, confirm: final })} />
        case "selecao":
            return (
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor={id}>{def.label}</Label>
                    <Select value={typeof value === "string" ? value : NONE} disabled={disabled} onValueChange={(next) => set(next === NONE ? null : next)}>
                        <SelectTrigger id={id}>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {def.opcional && <SelectItem value={NONE}>Nenhum</SelectItem>}
                            {def.opcoes.map((option) => (
                                <SelectItem key={option.valor} value={option.valor}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )
        case "booleano":
            return (
                <div className="flex items-center justify-between gap-3">
                    <Label htmlFor={id}>{def.label}</Label>
                    <Switch id={id} checked={value === true} disabled={disabled} onCheckedChange={(checked) => set(checked)} />
                </div>
            )
        case "imagem":
            return (
                <div className="flex flex-col gap-2">
                    <ImageUpload disabled={disabled} onUploaded={(url) => set(url)} />
                    <TextField def={{ kind: "url", path: def.path, label: `${def.label} (endereço https://)`, max: 500 }} value={typeof value === "string" ? value : ""} disabled={disabled} check={(next) => editor.check([op(next)])} onCommit={(next, final) => set(next, { key: true, confirm: final })} />
                </div>
            )
        case "codigo":
            return null
        case "lista":
            return <ListEditor block={block} def={def} path={path} disabled={disabled} />
    }
}

function ListEditor({ block, def, path, disabled }: { block: LandingBlock; def: Extract<LandingFieldDef, { kind: "lista" }>; path: string; disabled: boolean }) {
    const editor = useLandingEditor()
    const items = (read(block, path) as { id: string }[] | undefined) ?? []
    const setList = (next: unknown[], label: string) => editor.apply([{ op: "set-field", bloco: block.id, campo: path, valor: next }], { label, confirm: true })
    const move = (index: number, delta: number) => {
        const next = [...items]
        const [item] = next.splice(index, 1)
        next.splice(index + delta, 0, item)
        setList(next, `Mover ${def.itemLabel.toLowerCase()}`)
    }
    return (
        <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-medium">
                {def.label} ({items.length} de {def.max})
            </legend>
            {items.map((item, index) => (
                <div key={item.id} className="flex flex-col gap-3 rounded-md border bg-muted/30 p-3">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {def.itemLabel} {index + 1}
                        </span>
                        <span className="flex gap-1">
                            <Button type="button" size="icon" variant="ghost" className="size-7" aria-label={`Subir ${def.itemLabel.toLowerCase()} ${index + 1}`} disabled={disabled || index === 0} onClick={() => move(index, -1)}>
                                <ArrowUp aria-hidden className="size-3.5" />
                            </Button>
                            <Button type="button" size="icon" variant="ghost" className="size-7" aria-label={`Descer ${def.itemLabel.toLowerCase()} ${index + 1}`} disabled={disabled || index === items.length - 1} onClick={() => move(index, 1)}>
                                <ArrowDown aria-hidden className="size-3.5" />
                            </Button>
                            <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="size-7"
                                aria-label={`Remover ${def.itemLabel.toLowerCase()} ${index + 1}`}
                                disabled={disabled || items.length <= def.min}
                                title={items.length <= def.min ? `Mantenha ao menos ${def.min}` : undefined}
                                onClick={() => setList(items.filter((other) => other.id !== item.id), `Remover ${def.itemLabel.toLowerCase()}`)}
                            >
                                <Trash2 aria-hidden className="size-3.5" />
                            </Button>
                        </span>
                    </div>
                    {def.campos.map((field) => (
                        <FieldEditor key={field.path} block={block} def={field} base={`${path}.#${item.id}`} disabled={disabled} />
                    ))}
                </div>
            ))}
            {items.length <= def.min && <p className="text-xs text-muted-foreground">Mantenha ao menos {def.min}.</p>}
            <Button type="button" variant="outline" size="sm" disabled={disabled || items.length >= def.max} onClick={() => setList([...items, def.novoItem()], `Adicionar ${def.itemLabel.toLowerCase()}`)}>
                <Plus aria-hidden />
                {items.length >= def.max ? `Limite de ${def.max} atingido` : `Adicionar ${def.itemLabel.toLowerCase()}`}
            </Button>
        </fieldset>
    )
}
