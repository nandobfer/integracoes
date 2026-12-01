import { z } from "zod"
import { LANDING_ID_PATTERN } from "./ids"
import { emptyBlockMotion, emptyPageMotion, emptySectionMotion, LANDING_BLOCK_MOTION_FIELDS, LANDING_PAGE_MOTION_FIELDS, LANDING_SECTION_MOTION_FIELDS, type LandingBlock, type LandingDocument, type LandingSection } from "./definition"
import { findBlock, findSection } from "./rules"

/**
 * Operações sobre o rascunho (módulo PURO): o mesmo redutor no navegador (prévia otimista, desfazer) e no servidor
 * (gravação). Cada operação muda UM ponto do documento; o resultado é sempre validado depois pelo schema do documento.
 * Schemas estritos e SEM `.default()`: uma operação parcial nunca reescreve o que ninguém mandou mudar.
 */

const id = z.string({ error: "Id inválido" }).regex(LANDING_ID_PATTERN, "Id inválido")
const index = z.number({ error: "Posição inválida" }).int("Posição inválida").min(0, "Posição inválida")
const anyValue = z.unknown()

export const LANDING_STYLE_FIELDS = ["fonte", "cor", "peso", "tamanho", "alturaLinha", "alinhamento"] as const
export const LANDING_SECTION_FIELDS = ["visivel", "rotuloMenu", "layout.modo", "layout.colunas", "espacamento.topo", "espacamento.base", "espacamento.gap"] as const
/** Todos os campos de movimento (os de página, seção e bloco); cada alvo aceita só os seus. */
export const LANDING_MOTION_FIELDS = [...new Set([...LANDING_PAGE_MOTION_FIELDS, ...LANDING_SECTION_MOTION_FIELDS, ...LANDING_BLOCK_MOTION_FIELDS])] as [string, ...string[]]

export const landingOpSchema = z.discriminatedUnion(
    "op",
    [
        z.strictObject({ op: z.literal("set-field"), bloco: id, campo: z.string().min(1).max(200), valor: anyValue }),
        z.strictObject({ op: z.literal("set-style"), bloco: id, campo: z.enum(LANDING_STYLE_FIELDS), valor: anyValue }),
        z.strictObject({ op: z.literal("set-block-spacing"), bloco: id, campo: z.enum(["antes", "depois"]), valor: anyValue }),
        z.strictObject({ op: z.literal("set-block-columns"), bloco: id, valor: anyValue }),
        z.strictObject({ op: z.literal("set-section"), secao: id, campo: z.enum(LANDING_SECTION_FIELDS), valor: anyValue }),
        z.strictObject({ op: z.literal("set-seo"), campo: z.enum(["titulo", "descricao"]), valor: z.string() }),
        z.strictObject({ op: z.literal("insert-block"), secao: id, indice: index, bloco: z.record(z.string(), z.unknown()) }),
        z.strictObject({ op: z.literal("remove-block"), bloco: id }),
        z.strictObject({ op: z.literal("move-block"), bloco: id, secao: id, indice: index }),
        z.strictObject({ op: z.literal("replace-block"), bloco: z.record(z.string(), z.unknown()) }),
        z.strictObject({ op: z.literal("insert-section"), indice: index, secao: z.record(z.string(), z.unknown()) }),
        z.strictObject({ op: z.literal("remove-section"), secao: id }),
        z.strictObject({ op: z.literal("move-section"), secao: id, indice: index }),
        z.strictObject({ op: z.literal("set-motion"), alvo: z.enum(["pagina", "secao", "bloco"], { error: "Alvo do movimento inválido" }), id: id.optional(), campo: z.enum(LANDING_MOTION_FIELDS, { error: "Campo de movimento inválido" }), valor: anyValue }),
    ],
    { error: "Operação inválida" },
)

export type LandingOp = z.infer<typeof landingOpSchema>
type MotionOp = Extract<LandingOp, { op: "set-motion" }>
export const landingOpsSchema = z.array(landingOpSchema).min(1, "Nenhuma alteração").max(200, "Alterações demais de uma vez")

export class LandingOpError extends Error {
    constructor(message: string) {
        super(message)
        this.name = "LandingOpError"
    }
}

export const LANDING_MISSING_BLOCK = "O elemento não existe mais: outra pessoa pode tê-lo removido. A prévia foi atualizada."
export const LANDING_MISSING_SECTION = "A seção não existe mais: outra pessoa pode tê-la removido. A prévia foi atualizada."

// ── Caminhos dentro do conteúdo (`titulo`, `itens.#id.texto`) ────────────────

type Container = Record<string, unknown> | unknown[]

function step(container: unknown, segment: string): { holder: Container; key: string | number } {
    if (segment.startsWith("#")) {
        if (!Array.isArray(container)) throw new LandingOpError("Campo inválido")
        const position = container.findIndex((item) => (item as { id?: unknown } | null)?.id === segment.slice(1))
        if (position < 0) throw new LandingOpError("O item não existe mais: outra pessoa pode tê-lo removido.")
        return { holder: container, key: position }
    }
    if (!container || typeof container !== "object" || Array.isArray(container) || !/^[A-Za-z][A-Za-z0-9_]*$/.test(segment)) throw new LandingOpError("Campo inválido")
    return { holder: container as Record<string, unknown>, key: segment }
}

function resolvePath(root: Record<string, unknown>, path: string): { holder: Container; key: string | number } {
    const segments = path.split(".")
    let current: unknown = root
    for (let i = 0; i < segments.length - 1; i++) {
        const { holder, key } = step(current, segments[i])
        current = (holder as Record<string | number, unknown>)[key]
    }
    return step(current, segments[segments.length - 1])
}

export function readLandingPath(root: Record<string, unknown>, path: string): unknown {
    const { holder, key } = resolvePath(root, path)
    return (holder as Record<string | number, unknown>)[key]
}

function writePath(root: Record<string, unknown>, path: string, value: unknown): void {
    const { holder, key } = resolvePath(root, path)
    if (!Array.isArray(holder) && !(key in holder)) throw new LandingOpError("Campo inválido")
    ;(holder as Record<string | number, unknown>)[key] = value
}

// ── Aplicação ─────────────────────────────────────────────────────────────────

function requireBlock(doc: LandingDocument, blockId: string) {
    const found = findBlock(doc, blockId)
    if (!found) throw new LandingOpError(LANDING_MISSING_BLOCK)
    return found
}

function requireSection(doc: LandingDocument, sectionId: string) {
    const found = findSection(doc, sectionId)
    if (!found) throw new LandingOpError(LANDING_MISSING_SECTION)
    return found
}

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max))

function writeSectionField(section: LandingSection, field: (typeof LANDING_SECTION_FIELDS)[number], value: unknown): void {
    const [head, tail] = field.split(".") as [keyof LandingSection, string | undefined]
    if (tail) (section[head] as unknown as Record<string, unknown>)[tail] = value
    else (section as unknown as Record<string, unknown>)[head] = value
}

function readSectionField(section: LandingSection, field: (typeof LANDING_SECTION_FIELDS)[number]): unknown {
    const [head, tail] = field.split(".") as [keyof LandingSection, string | undefined]
    return tail ? (section[head] as unknown as Record<string, unknown>)[tail] : section[head]
}

/** Objeto de movimento do alvo (criado com tudo no padrão, se faltar). */
function motionHolder(doc: LandingDocument, op: MotionOp, create: boolean): Record<string, unknown> | null {
    const allowed: readonly string[] = op.alvo === "pagina" ? LANDING_PAGE_MOTION_FIELDS : op.alvo === "secao" ? LANDING_SECTION_MOTION_FIELDS : LANDING_BLOCK_MOTION_FIELDS
    if (!allowed.includes(op.campo)) throw new LandingOpError("Campo de movimento inválido para este alvo")
    if (op.alvo === "pagina") {
        if (!doc.movimento && create) doc.movimento = emptyPageMotion()
        return (doc.movimento as unknown as Record<string, unknown>) ?? null
    }
    if (!op.id) throw new LandingOpError("Informe o id do alvo do movimento")
    if (op.alvo === "secao") {
        const { section } = requireSection(doc, op.id)
        if (!section.movimento && create) section.movimento = emptySectionMotion()
        return (section.movimento as unknown as Record<string, unknown>) ?? null
    }
    const { block } = requireBlock(doc, op.id)
    if (!block.movimento && create) block.movimento = emptyBlockMotion()
    return (block.movimento as unknown as Record<string, unknown>) ?? null
}

/** Aplica UMA operação no documento (mutando-o). Lança `LandingOpError` com a mensagem para a pessoa. */
function applyInPlace(doc: LandingDocument, op: LandingOp): void {
    switch (op.op) {
        case "set-field":
            writePath(requireBlock(doc, op.bloco).block.conteudo, op.campo, op.valor)
            return
        case "set-style":
            ;(requireBlock(doc, op.bloco).block.estilo as unknown as Record<string, unknown>)[op.campo] = op.valor
            return
        case "set-block-spacing":
            ;(requireBlock(doc, op.bloco).block.espacamento as unknown as Record<string, unknown>)[op.campo] = op.valor
            return
        case "set-block-columns":
            requireBlock(doc, op.bloco).block.colunas = op.valor as LandingBlock["colunas"]
            return
        case "set-section":
            writeSectionField(requireSection(doc, op.secao).section, op.campo, op.valor)
            return
        case "set-seo":
            doc.seo[op.campo] = op.valor
            return
        case "insert-block": {
            const { section } = requireSection(doc, op.secao)
            const block = op.bloco as unknown as LandingBlock
            if (typeof block.id !== "string" || findBlock(doc, block.id)) throw new LandingOpError("Este elemento já existe na página.")
            section.blocos.splice(clamp(op.indice, section.blocos.length), 0, block)
            return
        }
        case "remove-block": {
            const { section, blockIndex } = requireBlock(doc, op.bloco)
            section.blocos.splice(blockIndex, 1)
            return
        }
        case "move-block": {
            const from = requireBlock(doc, op.bloco)
            const { section: target } = requireSection(doc, op.secao)
            from.section.blocos.splice(from.blockIndex, 1)
            target.blocos.splice(clamp(op.indice, target.blocos.length), 0, from.block)
            return
        }
        case "replace-block": {
            const next = op.bloco as unknown as LandingBlock
            const { section, blockIndex } = requireBlock(doc, String(next.id))
            section.blocos[blockIndex] = next
            return
        }
        case "insert-section": {
            const section = op.secao as unknown as LandingSection
            if (typeof section.id !== "string" || findSection(doc, section.id)) throw new LandingOpError("Esta seção já existe na página.")
            doc.secoes.splice(clamp(op.indice, doc.secoes.length), 0, section)
            return
        }
        case "remove-section": {
            const { index: position } = requireSection(doc, op.secao)
            doc.secoes.splice(position, 1)
            return
        }
        case "move-section": {
            const { section, index: position } = requireSection(doc, op.secao)
            doc.secoes.splice(position, 1)
            doc.secoes.splice(clamp(op.indice, doc.secoes.length), 0, section)
            return
        }
        case "set-motion":
            motionHolder(doc, op, true)![op.campo] = op.valor
            return
    }
}

const clone = <T>(value: T): T => structuredClone(value)

/** Aplica as operações em ordem e devolve um documento NOVO (o original não muda). */
export function applyLandingOps(doc: LandingDocument, ops: readonly LandingOp[]): LandingDocument {
    const next = clone(doc)
    for (const op of ops) applyInPlace(next, op)
    return next
}

/** Operação inversa (desfazer), calculada sobre o documento ANTES da operação. */
export function invertLandingOp(before: LandingDocument, op: LandingOp): LandingOp {
    switch (op.op) {
        case "set-field":
            return { op: "set-field", bloco: op.bloco, campo: op.campo, valor: clone(readLandingPath(requireBlock(before, op.bloco).block.conteudo, op.campo)) }
        case "set-style":
            return { op: "set-style", bloco: op.bloco, campo: op.campo, valor: clone((requireBlock(before, op.bloco).block.estilo as unknown as Record<string, unknown>)[op.campo]) }
        case "set-block-spacing":
            return { op: "set-block-spacing", bloco: op.bloco, campo: op.campo, valor: clone(requireBlock(before, op.bloco).block.espacamento[op.campo]) }
        case "set-block-columns":
            return { op: "set-block-columns", bloco: op.bloco, valor: clone(requireBlock(before, op.bloco).block.colunas) }
        case "set-section":
            return { op: "set-section", secao: op.secao, campo: op.campo, valor: clone(readSectionField(requireSection(before, op.secao).section, op.campo)) }
        case "set-seo":
            return { op: "set-seo", campo: op.campo, valor: before.seo[op.campo] }
        case "insert-block":
            return { op: "remove-block", bloco: String((op.bloco as { id?: unknown }).id) }
        case "remove-block": {
            const found = requireBlock(before, op.bloco)
            return { op: "insert-block", secao: found.section.id, indice: found.blockIndex, bloco: clone(found.block) as unknown as Record<string, unknown> }
        }
        case "move-block": {
            const found = requireBlock(before, op.bloco)
            return { op: "move-block", bloco: op.bloco, secao: found.section.id, indice: found.blockIndex }
        }
        case "replace-block": {
            const found = requireBlock(before, String((op.bloco as { id?: unknown }).id))
            return { op: "replace-block", bloco: clone(found.block) as unknown as Record<string, unknown> }
        }
        case "insert-section":
            return { op: "remove-section", secao: String((op.secao as { id?: unknown }).id) }
        case "remove-section": {
            const found = requireSection(before, op.secao)
            return { op: "insert-section", indice: found.index, secao: clone(found.section) as unknown as Record<string, unknown> }
        }
        case "move-section":
            return { op: "move-section", secao: op.secao, indice: requireSection(before, op.secao).index }
        case "set-motion":
            return { ...op, valor: clone(motionHolder(before, op, false)?.[op.campo] ?? null) }
    }
}

/** Inversas de uma sequência (na ordem de desfazer) e o documento depois de aplicá-la. */
export function applyWithInverse(doc: LandingDocument, ops: readonly LandingOp[]): { doc: LandingDocument; inverse: LandingOp[] } {
    let current = doc
    const inverse: LandingOp[] = []
    for (const op of ops) {
        inverse.unshift(invertLandingOp(current, op))
        current = applyLandingOps(current, [op])
    }
    return { doc: current, inverse }
}

/** Elementos atingidos por uma operação (travas e conflitos): blocos e, nas de seção, todos os blocos dela. */
export function landingOpTargets(doc: LandingDocument, op: LandingOp): { blocks: string[]; sections: string[] } {
    switch (op.op) {
        case "set-field":
        case "set-style":
        case "set-block-spacing":
        case "set-block-columns":
        case "remove-block":
        case "move-block":
            return { blocks: [op.bloco], sections: [] }
        case "replace-block":
            return { blocks: [String((op.bloco as { id?: unknown }).id)], sections: [] }
        case "remove-section":
        case "move-section":
            return { blocks: findSection(doc, op.secao)?.section.blocos.map((block) => block.id) ?? [], sections: [op.secao] }
        case "set-section":
            return { blocks: [], sections: [op.secao] }
        case "set-motion":
            return op.alvo === "bloco" && op.id ? { blocks: [op.id], sections: [] } : op.alvo === "secao" && op.id ? { blocks: [], sections: [op.id] } : { blocks: [], sections: [] }
        default:
            return { blocks: [], sections: [] }
    }
}

/** Operação que só muda o texto/estilo de um bloco (não muda a estrutura da página). */
export const isStructuralOp = (op: LandingOp) => ["insert-block", "remove-block", "move-block", "insert-section", "remove-section", "move-section", "replace-block"].includes(op.op)
