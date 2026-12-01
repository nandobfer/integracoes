import { LANDING_MOTION_NONE, LANDING_SLOT_TYPE, type LandingBlock, type LandingDocument, type LandingKitModel, type LandingMotionEffect, type LandingSection } from "./definition"

/**
 * Regras da página que o schema de cada bloco não enxerga sozinho (módulo PURO): ids únicos, seções obrigatórias,
 * posição fixa do topo e do rodapé, seções únicas, blocos aceitos em cada seção e o nome no menu. As mesmas regras
 * valem no editor (antes de enviar), na API (antes de gravar), na publicação e para os agentes de IA.
 */

export interface LandingProblem {
    path: (string | number)[]
    message: string
}

/** Blocos que uma seção aceita. */
export function blockAllowedIn(model: LandingKitModel, sectionType: string, blockType: string): boolean {
    const section = model.secoes[sectionType]
    const block = model.blocos[blockType]
    if (!section || !block) return false
    if (block.secoes && !block.secoes.includes(sectionType)) return false
    if (section.blocos) return section.blocos.includes(blockType)
    return Boolean(block.secoes) || Boolean(block.novo)
}

function collectItemIds(value: unknown, into: string[]): void {
    if (Array.isArray(value)) {
        for (const item of value) {
            if (item && typeof item === "object" && typeof (item as { id?: unknown }).id === "string") into.push((item as { id: string }).id)
            collectItemIds(item, into)
        }
    } else if (value && typeof value === "object") {
        for (const child of Object.values(value)) collectItemIds(child, into)
    }
}

export function landingDocumentProblems(model: LandingKitModel, doc: LandingDocument): LandingProblem[] {
    const problems: LandingProblem[] = []
    const sectionIds = new Set<string>()
    const blockIds = new Set<string>()
    const count = new Map<string, number>()

    if (doc.secoes.length > model.limites.secoes) problems.push({ path: ["secoes"], message: `Use no máximo ${model.limites.secoes} seções` })

    doc.secoes.forEach((section, index) => {
        const type = model.secoes[section.tipo]
        if (sectionIds.has(section.id)) problems.push({ path: ["secoes", index, "id"], message: "Seção repetida" })
        sectionIds.add(section.id)
        count.set(section.tipo, (count.get(section.tipo) ?? 0) + 1)
        if (!type) return
        if (type.obrigatoria && !section.visivel) problems.push({ path: ["secoes", index, "visivel"], message: `A seção "${type.label}" não pode ser escondida` })
        if (type.posicao === "primeira" && index !== 0) problems.push({ path: ["secoes", index], message: `A seção "${type.label}" fica sempre no começo da página` })
        if (type.posicao === "ultima" && index !== doc.secoes.length - 1) problems.push({ path: ["secoes", index], message: `A seção "${type.label}" fica sempre no fim da página` })
        if (type.menu && !model.menu && section.visivel && !section.rotuloMenu) problems.push({ path: ["secoes", index, "rotuloMenu"], message: `Informe o nome da seção "${type.label}" no menu` })
        if (section.blocos.length > model.limites.blocosPorSecao) problems.push({ path: ["secoes", index, "blocos"], message: `Use no máximo ${model.limites.blocosPorSecao} blocos por seção` })
        section.blocos.forEach((block, blockIndex) => {
            if (blockIds.has(block.id)) problems.push({ path: ["secoes", index, "blocos", blockIndex, "id"], message: "Bloco repetido" })
            blockIds.add(block.id)
            if (!blockAllowedIn(model, section.tipo, block.tipo)) {
                const label = model.blocos[block.tipo]?.label ?? block.tipo
                problems.push({ path: ["secoes", index, "blocos", blockIndex, "tipo"], message: `O bloco "${label}" não cabe na seção "${type.label}"` })
            }
            const itemIds: string[] = []
            collectItemIds(block.conteudo, itemIds)
            if (new Set(itemIds).size !== itemIds.length) problems.push({ path: ["secoes", index, "blocos", blockIndex, "conteudo"], message: "Item repetido na lista" })
            const blockType = model.blocos[block.tipo]
            if (blockType?.unico) count.set(`bloco:${block.tipo}`, (count.get(`bloco:${block.tipo}`) ?? 0) + 1)
            for (const problem of blockMotionProblems(model, block)) problems.push({ path: ["secoes", index, "blocos", blockIndex, "movimento", problem.field], message: problem.message })
        })
        if (section.movimento?.detalhes != null && model.movimentos && !type.movimento?.detalhes) problems.push({ path: ["secoes", index, "movimento", "detalhes"], message: `A seção "${type.label}" não tem detalhes animados` })
    })

    for (const block of Object.values(model.blocos)) {
        if (block.unico && (count.get(`bloco:${block.tipo}`) ?? 0) > 1) problems.push({ path: ["secoes"], message: `O elemento "${block.label}" só pode aparecer uma vez na página` })
    }
    if (model.problemas) problems.push(...model.problemas(doc))

    for (const type of Object.values(model.secoes)) {
        const n = count.get(type.tipo) ?? 0
        if (type.obrigatoria && n === 0) problems.push({ path: ["secoes"], message: `A seção "${type.label}" é obrigatória` })
        if ((type.unica || type.obrigatoria || type.posicao) && n > 1) problems.push({ path: ["secoes"], message: `A seção "${type.label}" só pode aparecer uma vez` })
    }
    return problems
}

/** Avisos que não impedem publicar (ex.: sem nenhum botão de sessão a página fica sem acesso ao login). */
export function landingDocumentWarnings(model: LandingKitModel, doc: LandingDocument): string[] {
    const warnings: string[] = []
    if (Object.values(model.blocos).some((block) => block.sessao) && countSessionBlocks(model, doc) === 0) warnings.push(LANDING_NO_SESSION_WARNING)
    if (model.avisos) warnings.push(...model.avisos(doc))
    return warnings
}

/** Efeito do catálogo cabe neste tipo de bloco? */
const effectFits = (effects: readonly LandingMotionEffect[], token: string, blockType: string) => {
    const effect = effects.find((item) => item.token === token)
    return Boolean(effect && (!effect.blocos || effect.blocos.includes(blockType)))
}

/** Movimento do bloco que o tipo não aceita (grupo não declarado ou efeito que não cabe nele). */
export function blockMotionProblems(model: LandingKitModel, block: LandingBlock): { field: string; message: string }[] {
    const catalog = model.movimentos
    const motion = block.movimento
    if (!catalog || !motion) return []
    const type = model.blocos[block.tipo]
    const label = type?.label ?? block.tipo
    const declared = type?.movimento ?? {}
    const out: { field: string; message: string }[] = []
    const group = (field: "entrada" | "interacao" | "laco", accepts: boolean, effects: readonly LandingMotionEffect[], name: string) => {
        const value = motion[field]
        if (value === null || value === LANDING_MOTION_NONE) return
        if (!accepts) out.push({ field, message: `O elemento "${label}" não aceita ${name}` })
        else if (!effectFits(effects, value, block.tipo)) out.push({ field, message: `O efeito escolhido não cabe no elemento "${label}"` })
    }
    group("entrada", declared.entrada !== false, catalog.entradas, "animação de entrada")
    group("interacao", Boolean(declared.interacao), catalog.interacoes, "efeito ao passar o mouse")
    group("laco", Boolean(declared.laco), catalog.lacos, "animação contínua")
    if (motion.detalhes !== null && !declared.detalhes) out.push({ field: "detalhes", message: `O elemento "${label}" não tem detalhes animados` })
    return out
}

/** Efeitos de um grupo que cabem num tipo de bloco (para o painel e os agentes). */
export function motionEffectsFor(effects: readonly LandingMotionEffect[], blockType: string): LandingMotionEffect[] {
    return effects.filter((effect) => !effect.blocos || effect.blocos.includes(blockType))
}

/**
 * Destino de link que aparece na página: âncora para uma seção escondida ou que não existe não aparece (seria um
 * link morto). Endereços e a âncora vazia (`#`) sempre aparecem.
 */
export function landingVisibleHref(doc: LandingDocument, href: string): boolean {
    if (!href.startsWith("#") || href.length === 1) return true
    const section = doc.secoes.find((item) => item.id === href.slice(1))
    return Boolean(section?.visivel)
}

export const LANDING_NO_SESSION_WARNING = "A página fica sem nenhum botão de sessão: quem visita não terá acesso ao login."

export function countSessionBlocks(model: LandingKitModel, doc: LandingDocument): number {
    return doc.secoes.filter((section) => section.visivel).reduce((total, section) => total + section.blocos.filter((block) => model.blocos[block.tipo]?.sessao).length, 0)
}

// ── Navegação no documento ──────────────────────────────────────────────────

export interface LandingBlockLocation {
    section: LandingSection
    sectionIndex: number
    block: LandingBlock
    blockIndex: number
}

export function findBlock(doc: LandingDocument, blockId: string): LandingBlockLocation | null {
    for (let sectionIndex = 0; sectionIndex < doc.secoes.length; sectionIndex++) {
        const section = doc.secoes[sectionIndex]
        const blockIndex = section.blocos.findIndex((block) => block.id === blockId)
        if (blockIndex >= 0) return { section, sectionIndex, block: section.blocos[blockIndex], blockIndex }
    }
    return null
}

export function findSection(doc: LandingDocument, sectionId: string): { section: LandingSection; index: number } | null {
    const index = doc.secoes.findIndex((section) => section.id === sectionId)
    return index >= 0 ? { section: doc.secoes[index], index } : null
}

/** Seção removível? (obrigatórias não). */
export function sectionRemovable(model: LandingKitModel, section: LandingSection): boolean {
    return !model.secoes[section.tipo]?.obrigatoria
}

/** Seção que pode mudar de lugar? (as de posição fixa não). */
export function sectionMovable(model: LandingKitModel, section: LandingSection): boolean {
    return !model.secoes[section.tipo]?.posicao
}

export const isSlotBlock = (block: Pick<LandingBlock, "tipo">) => block.tipo === LANDING_SLOT_TYPE

/** Rótulo curto do elemento (contorno, menu, travas): "Título · Início". */
export function blockLabel(model: LandingKitModel, doc: LandingDocument, blockId: string): string {
    const location = findBlock(doc, blockId)
    if (!location) return "Elemento"
    const type = model.blocos[location.block.tipo]
    const name = location.block.tipo === LANDING_SLOT_TYPE ? `Slot "${String(location.block.conteudo.nome ?? "")}"` : (type?.label ?? location.block.tipo)
    return `${name} · ${sectionLabel(model, location.section)}`
}

export function sectionLabel(model: LandingKitModel, section: LandingSection): string {
    return section.rotuloMenu || model.secoes[section.tipo]?.label || "Seção"
}
