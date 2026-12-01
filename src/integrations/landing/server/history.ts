import type { LandingDocument, LandingKitModel } from "../document/definition"
import type { LandingOp } from "../document/ops"
import { blockLabel, findSection, sectionLabel } from "../document/rules"

/** Descrição curta de um lote de operações (histórico do rascunho e auditoria). Módulo PURO. */

function describeOp(model: LandingKitModel, before: LandingDocument, op: LandingOp): string {
    const section = (id: string) => {
        const found = findSection(before, id)
        return found ? sectionLabel(model, found.section) : "seção"
    }
    switch (op.op) {
        case "set-field":
            return `Editou ${blockLabel(model, before, op.bloco)}`
        case "set-style":
            return `Mudou o estilo de ${blockLabel(model, before, op.bloco)}`
        case "set-block-spacing":
            return `Mudou o espaçamento de ${blockLabel(model, before, op.bloco)}`
        case "set-block-columns":
            return `Mudou as colunas de ${blockLabel(model, before, op.bloco)}`
        case "set-section":
            return op.campo === "visivel" ? `${op.valor ? "Mostrou" : "Escondeu"} a seção ${section(op.secao)}` : `Ajustou a seção ${section(op.secao)}`
        case "set-seo":
            return "Editou o título ou a descrição nos buscadores"
        case "insert-block": {
            const type = model.blocos[String((op.bloco as { tipo?: unknown }).tipo)]
            return `Adicionou ${type?.label ?? "um elemento"} em ${section(op.secao)}`
        }
        case "remove-block":
            return `Removeu ${blockLabel(model, before, op.bloco)}`
        case "move-block":
            return `Moveu ${blockLabel(model, before, op.bloco)}`
        case "replace-block":
            return `Substituiu ${blockLabel(model, before, String((op.bloco as { id?: unknown }).id))}`
        case "insert-section": {
            const type = model.secoes[String((op.secao as { tipo?: unknown }).tipo)]
            return `Adicionou a seção ${type?.label ?? ""}`.trim()
        }
        case "remove-section":
            return `Removeu a seção ${section(op.secao)}`
        case "move-section":
            return `Moveu a seção ${section(op.secao)}`
        case "set-motion":
            if (op.alvo === "pagina") return "Mudou as animações da página"
            if (op.alvo === "secao") return `Mudou o movimento da seção ${section(op.id ?? "")}`
            return `Mudou o movimento de ${blockLabel(model, before, op.id ?? "")}`
    }
}

export function describeLandingOps(model: LandingKitModel, before: LandingDocument, ops: readonly LandingOp[]): string {
    const parts = [...new Set(ops.map((op) => describeOp(model, before, op)))]
    return parts.length > 3 ? `${parts.slice(0, 3).join("; ")} e mais ${parts.length - 3}` : parts.join("; ")
}
