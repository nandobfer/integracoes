import { LANDING_SLOT_TYPE, type LandingBlock, type LandingDocument, type LandingSection } from "./definition"

/**
 * Resumo do que muda do documento vigente para o rascunho (módulo PURO): base da confirmação de publicar
 * ("3 seções alteradas, 1 elemento novo, 2 slots") e da auditoria.
 */

export interface LandingDiff {
    secoesNovas: number
    secoesRemovidas: number
    secoesAlteradas: number
    blocosNovos: number
    blocosRemovidos: number
    blocosAlterados: number
    ordemAlterada: boolean
    seoAlterado: boolean
    /** Animações da página (chave geral e rolagem suave) alteradas. */
    movimentoAlterado: boolean
    /** Slots de código no rascunho. */
    slots: number
    /** Ids das seções e dos blocos alterados (destaque na prévia). */
    alterados: string[]
}

/** JSON com as chaves em ordem: a ordem das chaves (schema × criação) não conta como mudança. */
export function stableStringify(value: unknown): string {
    if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`
    if (value && typeof value === "object") return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify((value as Record<string, unknown>)[key])}`).join(",")}}`
    return JSON.stringify(value) ?? "null"
}

/** Movimento todo no padrão (ou ausente) conta como "sem movimento": criar o objeto vazio não é mudança. */
const motionKey = (motion: object | undefined) => (motion && Object.values(motion).some((value) => value !== null) ? motion : null)

function canonical<T extends { movimento?: object }>(value: T): Omit<T, "movimento"> & { movimento: object | null } {
    const { movimento, ...rest } = value
    return { ...rest, movimento: motionKey(movimento) }
}

const same = (a: unknown, b: unknown) => stableStringify(a) === stableStringify(b)

function sectionProps(section: LandingSection) {
    const { blocos: _blocos, ...rest } = canonical(section)
    return rest
}

export function diffLandingDocuments(current: LandingDocument, draft: LandingDocument): LandingDiff {
    const currentSections = new Map(current.secoes.map((section) => [section.id, section]))
    const draftSections = new Map(draft.secoes.map((section) => [section.id, section]))
    const currentBlocks = new Map<string, LandingBlock>(current.secoes.flatMap((section) => section.blocos.map((block) => [block.id, block] as const)))
    const draftBlocks = new Map<string, { block: LandingBlock; section: string; index: number }>(
        draft.secoes.flatMap((section) => section.blocos.map((block, index) => [block.id, { block, section: section.id, index }] as const)),
    )
    const changed = new Set<string>()
    const diff: LandingDiff = {
        secoesNovas: 0,
        secoesRemovidas: 0,
        secoesAlteradas: 0,
        blocosNovos: 0,
        blocosRemovidos: 0,
        blocosAlterados: 0,
        ordemAlterada: false,
        seoAlterado: !same(current.seo, draft.seo),
        movimentoAlterado: !same(motionKey(current.movimento), motionKey(draft.movimento)),
        slots: draft.secoes.reduce((total, section) => total + section.blocos.filter((block) => block.tipo === LANDING_SLOT_TYPE).length, 0),
        alterados: [],
    }

    for (const [blockId, entry] of draftBlocks) {
        const before = currentBlocks.get(blockId)
        if (!before) {
            diff.blocosNovos++
            changed.add(blockId)
            changed.add(entry.section)
        } else if (!same(canonical(before), canonical(entry.block))) {
            diff.blocosAlterados++
            changed.add(blockId)
            changed.add(entry.section)
        }
    }
    for (const [blockId] of currentBlocks) if (!draftBlocks.has(blockId)) diff.blocosRemovidos++

    for (const section of draft.secoes) {
        const before = currentSections.get(section.id)
        if (!before) {
            diff.secoesNovas++
            continue
        }
        const blockOrder = (s: LandingSection) => s.blocos.map((block) => block.id).join(",")
        const blocksRemoved = before.blocos.some((block) => !draftBlocks.has(block.id))
        if (changed.has(section.id) || blocksRemoved || !same(sectionProps(before), sectionProps(section)) || blockOrder(before) !== blockOrder(section)) {
            diff.secoesAlteradas++
            changed.add(section.id)
        }
    }
    for (const [sectionId] of currentSections) if (!draftSections.has(sectionId)) diff.secoesRemovidas++
    const order = (doc: LandingDocument) => doc.secoes.map((section) => section.id).filter((sectionId) => currentSections.has(sectionId) && draftSections.has(sectionId))
    diff.ordemAlterada = order(current).join(",") !== order(draft).join(",")
    diff.alterados = [...changed]
    return diff
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** "3 seções alteradas, 1 elemento novo, 2 slots" (sem mudança: "Sem alterações"). */
export function formatLandingDiff(diff: LandingDiff): string {
    const parts: string[] = []
    if (diff.secoesAlteradas) parts.push(plural(diff.secoesAlteradas, "seção alterada", "seções alteradas"))
    if (diff.secoesNovas) parts.push(plural(diff.secoesNovas, "seção nova", "seções novas"))
    if (diff.secoesRemovidas) parts.push(plural(diff.secoesRemovidas, "seção removida", "seções removidas"))
    if (diff.blocosNovos) parts.push(plural(diff.blocosNovos, "elemento novo", "elementos novos"))
    if (diff.blocosRemovidos) parts.push(plural(diff.blocosRemovidos, "elemento removido", "elementos removidos"))
    if (diff.ordemAlterada) parts.push("ordem das seções alterada")
    if (diff.seoAlterado) parts.push("título ou descrição nos buscadores alterados")
    if (diff.movimentoAlterado) parts.push("animações da página alteradas")
    if (!parts.length) return "Sem alterações"
    if (diff.slots) parts.push(plural(diff.slots, "slot", "slots"))
    return parts.join(", ")
}

export const hasLandingChanges = (diff: LandingDiff) =>
    diff.secoesAlteradas + diff.secoesNovas + diff.secoesRemovidas + diff.blocosNovos + diff.blocosRemovidos + diff.blocosAlterados > 0 || diff.ordemAlterada || diff.seoAlterado || diff.movimentoAlterado
