"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { cn } from "../../../../react/lib/utils"
import { Button } from "../../../../react/ui/button"
import { Label } from "../../../../react/ui/label"
import { Textarea } from "../../../../react/ui/textarea"
import { LEGAL_AI_ANSWER_TEXT_MAX, LEGAL_AI_DONT_KNOW_ID, LEGAL_AI_TOPIC_LABELS, type LegalAiQuestionDto } from "../../index"

/**
 * Pergunta estruturada do Redator de termos: `fieldset` com a pergunta na `legend`, o contexto e as alternativas como
 * cartões clicáveis (radio ou checkbox nativos: o teclado funciona sozinho), "Não sei" separado e exclusivo e o texto
 * livre quando a pergunta aceita. "Responder" fica desabilitado com o motivo até a resposta valer; Ctrl/Cmd+Enter envia.
 */

export interface LegalAiQuestionAnswer {
    opcoes: string[]
    texto: string
}

/** Por que ainda não dá para responder (`null` = pode). Espelha a validação do servidor. */
export function legalAiAnswerBlock(question: LegalAiQuestionDto, answer: LegalAiQuestionAnswer): string | null {
    const dontKnow = answer.opcoes.includes(LEGAL_AI_DONT_KNOW_ID)
    const texto = answer.texto.trim()
    if (dontKnow) return null
    if (question.tipo === "texto") return texto ? null : "Escreva a resposta ou escolha \"Não sei\"."
    if (question.tipo === "unica" && !answer.opcoes.length && !texto) return "Escolha uma opção ou \"Não sei\"."
    if (question.tipo === "multipla" && !answer.opcoes.length && !texto) return "Escolha pelo menos uma opção ou \"Não sei\"."
    return null
}

const optionCard = "flex cursor-pointer items-start gap-3 rounded-md border bg-card p-3 text-sm transition-colors hover:bg-accent/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring motion-reduce:transition-none"

export function LegalAiQuestion({ question, busy = false, submitLabel = "Responder", onSubmit, autoFocus = true }: { question: LegalAiQuestionDto; busy?: boolean; submitLabel?: string; onSubmit: (answer: LegalAiQuestionAnswer) => void; autoFocus?: boolean }) {
    const ids = useId()
    const [opcoes, setOpcoes] = useState<string[]>([])
    const [texto, setTexto] = useState("")
    const firstRef = useRef<HTMLInputElement | null>(null)
    const textRef = useRef<HTMLTextAreaElement | null>(null)

    useEffect(() => {
        setOpcoes([])
        setTexto("")
        if (!autoFocus) return
        if (question.tipo === "texto") textRef.current?.focus()
        else firstRef.current?.focus()
    }, [question.id, question.tipo, autoFocus])

    const dontKnow = opcoes.includes(LEGAL_AI_DONT_KNOW_ID)
    const choices = question.opcoes.filter((option) => option.id !== LEGAL_AI_DONT_KNOW_ID)
    const dontKnowOption = question.opcoes.find((option) => option.id === LEGAL_AI_DONT_KNOW_ID)
    const block = legalAiAnswerBlock(question, { opcoes, texto })
    const multiple = question.tipo === "multipla"

    const toggle = (id: string, checked: boolean) => {
        if (id === LEGAL_AI_DONT_KNOW_ID) {
            setOpcoes(checked ? [LEGAL_AI_DONT_KNOW_ID] : [])
            if (checked) setTexto("")
            return
        }
        setOpcoes((current) => {
            const others = current.filter((value) => value !== LEGAL_AI_DONT_KNOW_ID)
            if (!multiple) return checked ? [id] : []
            return checked ? [...others, id] : others.filter((value) => value !== id)
        })
    }

    const submit = () => {
        if (block || busy) return
        onSubmit({ opcoes, texto: dontKnow ? "" : texto.trim() })
    }
    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault()
            submit()
        }
    }
    const reasonId = `${ids}-motivo`

    return (
        <fieldset className="flex flex-col gap-3" onKeyDown={onKeyDown} disabled={busy} aria-describedby={question.contexto ? `${ids}-contexto` : undefined}>
            <legend className="flex flex-col gap-1">
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{LEGAL_AI_TOPIC_LABELS[question.tema]}</span>
                <span className="text-base font-semibold text-foreground">{question.pergunta}</span>
            </legend>
            {question.contexto && (
                <p id={`${ids}-contexto`} className="text-sm text-muted-foreground">
                    {question.contexto}
                </p>
            )}
            {choices.length > 0 && (
                <div className="flex flex-col gap-2" role="presentation">
                    {choices.map((option, index) => (
                        <label key={option.id} className={optionCard}>
                            <input
                                ref={index === 0 ? firstRef : undefined}
                                type={multiple ? "checkbox" : "radio"}
                                name={`${ids}-opcao`}
                                value={option.id}
                                checked={opcoes.includes(option.id)}
                                onChange={(event) => toggle(option.id, event.target.checked)}
                                className="mt-0.5 size-4 shrink-0 accent-primary"
                            />
                            <span className="flex flex-col gap-0.5">
                                <span className="font-medium text-foreground">{option.rotulo}</span>
                                {option.descricao && <span className="text-xs text-muted-foreground">{option.descricao}</span>}
                            </span>
                        </label>
                    ))}
                </div>
            )}
            {question.textoLivre.permitido && (
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`${ids}-texto`}>{question.tipo === "texto" ? (question.textoLivre.rotulo ?? "Sua resposta") : (question.textoLivre.rotulo ?? "Outro (descreva)")}</Label>
                    <Textarea
                        ref={textRef}
                        id={`${ids}-texto`}
                        rows={3}
                        maxLength={LEGAL_AI_ANSWER_TEXT_MAX}
                        value={texto}
                        disabled={dontKnow || busy}
                        onChange={(event) => {
                            setTexto(event.target.value)
                            if (event.target.value && dontKnow) setOpcoes([])
                        }}
                    />
                </div>
            )}
            {dontKnowOption && (
                <label className={cn(optionCard, "border-dashed has-[:checked]:border-warning has-[:checked]:bg-warning/10")}>
                    <input type="checkbox" name={`${ids}-nao-sei`} value={dontKnowOption.id} checked={dontKnow} onChange={(event) => toggle(dontKnowOption.id, event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-primary" />
                    <span className="flex flex-col gap-0.5">
                        <span className="font-medium text-foreground">{dontKnowOption.rotulo}</span>
                        {dontKnowOption.descricao && <span className="text-xs text-muted-foreground">{dontKnowOption.descricao}</span>}
                    </span>
                </label>
            )}
            <div className="flex flex-wrap items-center justify-end gap-3">
                {block && (
                    <p id={reasonId} className="text-xs text-muted-foreground">
                        {block}
                    </p>
                )}
                <Button type="button" disabled={Boolean(block) || busy} aria-describedby={block ? reasonId : undefined} onClick={submit}>
                    {submitLabel}
                </Button>
            </div>
        </fieldset>
    )
}
