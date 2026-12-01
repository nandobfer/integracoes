"use client"

import { Play } from "lucide-react"
import { Button } from "../../../../react/ui/button"
import {
    emptyBlockMotion,
    emptyPageMotion,
    emptySectionMotion,
    LANDING_MOTION_NONE,
    LANDING_SECTION_SEQUENCE_LABELS,
    LANDING_SECTION_SEQUENCES,
    LANDING_SECTION_TRIGGER_LABELS,
    LANDING_SECTION_TRIGGERS,
    type LandingBlock,
    type LandingMotionTiming,
    type LandingSection,
} from "../../document/definition"
import type { LandingOp } from "../../document/ops"
import { motionEffectsFor } from "../../document/rules"
import { useLandingEditor } from "./controller"
import { targetLabel } from "./fields"
import { OptionSelect } from "./TokenControls"

/**
 * Movimento no painel (aba "Movimento" e "Animações da página"): só os valores do catálogo do kit, "Padrão" (o do
 * componente) em cada campo, "Nenhuma" para tirar um efeito e "Tocar de novo" para ver a entrada outra vez na prévia.
 */

const timing = (values: readonly LandingMotionTiming[]) => values.map((value) => ({ value: value.token, label: `${value.ms} ms` }))
const onOff = (on: string, off: string) => [
    { value: "sim" as const, label: on },
    { value: "nao" as const, label: off },
]
const toBool = (value: "sim" | "nao" | null) => (value === null ? null : value === "sim")
const fromBool = (value: boolean | null) => (value === null ? null : value ? ("sim" as const) : ("nao" as const))

function ReplayButton({ id }: { id: string }) {
    const editor = useLandingEditor()
    return (
        <Button type="button" variant="outline" size="sm" onClick={() => editor.replay(id)} disabled={!editor.animations} title={editor.animations ? undefined : "Ligue \"Animações\" na barra para ver na prévia"}>
            <Play aria-hidden />
            Tocar de novo
        </Button>
    )
}

export function BlockMotionPanel({ block }: { block: LandingBlock }) {
    const editor = useLandingEditor()
    const catalog = editor.model.movimentos
    const type = editor.model.blocos[block.tipo]
    if (!catalog) return null
    const motion = { ...emptyBlockMotion(), ...block.movimento }
    const declared = type?.movimento ?? {}
    const disabled = !editor.canEdit || Boolean(editor.lockedBy(block.id))
    const set = (campo: string, valor: unknown, label: string) => editor.apply([{ op: "set-motion", alvo: "bloco", id: block.id, campo, valor } as LandingOp], { label, confirm: true })
    const effects = (list: typeof catalog.entradas) => [...motionEffectsFor(list, block.tipo).map((effect) => ({ value: effect.token, label: effect.label })), { value: LANDING_MOTION_NONE, label: "Nenhuma" }]
    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm font-semibold">{targetLabel(editor.model, editor.doc, block.id)}</p>
            {declared.entrada !== false && (
                <>
                    <OptionSelect label="Entrada" value={motion.entrada} options={effects(catalog.entradas)} disabled={disabled} onChange={(next) => set("entrada", next, "Entrada do elemento")} />
                    <OptionSelect label="Duração da entrada" value={motion.duracao} options={timing(catalog.duracoes)} disabled={disabled || motion.entrada === LANDING_MOTION_NONE} onChange={(next) => set("duracao", next, "Duração da entrada")} />
                    <OptionSelect label="Atraso da entrada" value={motion.atraso} options={timing(catalog.atrasos)} disabled={disabled || motion.entrada === LANDING_MOTION_NONE} onChange={(next) => set("atraso", next, "Atraso da entrada")} />
                </>
            )}
            {declared.interacao && <OptionSelect label="Ao passar o mouse" value={motion.interacao} options={effects(catalog.interacoes)} disabled={disabled} onChange={(next) => set("interacao", next, "Efeito ao passar o mouse")} />}
            {declared.laco && <OptionSelect label="Animação contínua" value={motion.laco} options={effects(catalog.lacos)} disabled={disabled} onChange={(next) => set("laco", next, "Animação contínua")} />}
            {declared.detalhes && <OptionSelect label={declared.detalhes} value={fromBool(motion.detalhes)} options={onOff("Animados", "Parados")} disabled={disabled} onChange={(next) => set("detalhes", toBool(next), declared.detalhes!)} />}
            <ReplayButton id={block.id} />
        </div>
    )
}

export function SectionMotionPanel({ section }: { section: LandingSection }) {
    const editor = useLandingEditor()
    const catalog = editor.model.movimentos
    if (!catalog) return null
    const type = editor.model.secoes[section.tipo]
    const motion = { ...emptySectionMotion(), ...section.movimento }
    const disabled = !editor.canEdit
    const set = (campo: string, valor: unknown, label: string) => editor.apply([{ op: "set-motion", alvo: "secao", id: section.id, campo, valor } as LandingOp], { label, confirm: true })
    return (
        <div className="flex flex-col gap-4">
            <OptionSelect label="Quando os elementos entram" value={motion.gatilho} options={LANDING_SECTION_TRIGGERS.map((value) => ({ value, label: LANDING_SECTION_TRIGGER_LABELS[value] }))} disabled={disabled} onChange={(next) => set("gatilho", next, "Gatilho da seção")} />
            <OptionSelect label="Sequência" value={motion.sequencia} options={LANDING_SECTION_SEQUENCES.map((value) => ({ value, label: LANDING_SECTION_SEQUENCE_LABELS[value] }))} disabled={disabled} onChange={(next) => set("sequencia", next, "Sequência da seção")} />
            <OptionSelect label="Intervalo entre os elementos" value={motion.intervalo} options={timing(catalog.intervalos)} disabled={disabled || motion.sequencia === "juntos" || motion.sequencia === "nenhuma"} onChange={(next) => set("intervalo", next, "Intervalo da seção")} />
            {type?.movimento?.detalhes && <OptionSelect label={type.movimento.detalhes} value={fromBool(motion.detalhes)} options={onOff("Animados", "Parados")} disabled={disabled} onChange={(next) => set("detalhes", toBool(next), type.movimento!.detalhes!)} />}
            <ReplayButton id={section.id} />
        </div>
    )
}

/** "Animações da página" na aba Página. */
export function PageMotionPanel() {
    const editor = useLandingEditor()
    if (!editor.model.movimentos) return null
    const motion = { ...emptyPageMotion(), ...editor.doc.movimento }
    const set = (campo: string, valor: unknown, label: string) => editor.apply([{ op: "set-motion", alvo: "pagina", campo, valor } as LandingOp], { label, confirm: true })
    return (
        <section className="flex flex-col gap-3 border-t pt-4" aria-labelledby="landing-movimento-pagina">
            <p id="landing-movimento-pagina" className="text-sm font-semibold">
                Animações da página
            </p>
            <OptionSelect label="Animações" value={fromBool(motion.ativo)} options={onOff("Ligadas", "Desligadas (tudo parado)")} disabled={!editor.canEdit} onChange={(next) => set("ativo", toBool(next), "Animações da página")} hint="Quem pede menos movimento no aparelho sempre vê a página parada." />
            <OptionSelect label="Rolagem até as seções" value={fromBool(motion.rolagemSuave)} options={onOff("Suave", "Direta")} disabled={!editor.canEdit} onChange={(next) => set("rolagemSuave", toBool(next), "Rolagem até as seções")} />
        </section>
    )
}
