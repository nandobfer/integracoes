import { newLandingId } from "./ids"
import type { LandingBlock, LandingBlockOrigin, LandingBlockSpacing, LandingDocument, LandingKitModel, LandingSection, LandingSectionSpacing } from "./definition"
import { findBlock, findSection } from "./rules"
import { emptyResponsive, emptyTextStyle } from "./tokens"

/** Criação de blocos e seções e os valores "Padrão" (módulo PURO). */

export const emptyBlockSpacing = (): LandingBlockSpacing => ({ antes: emptyResponsive(), depois: emptyResponsive() })
export const emptySectionSpacing = (): LandingSectionSpacing => ({ topo: emptyResponsive(), base: emptyResponsive(), gap: emptyResponsive() })

/** Bloco novo do tipo, com o conteúdo inicial da biblioteca (ou o informado). */
export function createLandingBlock(model: LandingKitModel, tipo: string, options: { conteudo?: Record<string, unknown>; origem?: LandingBlockOrigin; id?: string } = {}): LandingBlock {
    const type = model.blocos[tipo]
    if (!type) throw new Error(`Bloco desconhecido: ${tipo}`)
    const conteudo = options.conteudo ?? (type.novo?.() as Record<string, unknown> | undefined)
    if (!conteudo) throw new Error(`O bloco ${tipo} não pode ser criado pela biblioteca`)
    return { id: options.id ?? newLandingId("b"), tipo, origem: options.origem ?? "pessoa", conteudo, estilo: emptyTextStyle(), espacamento: emptyBlockSpacing(), colunas: emptyResponsive() }
}

/** Seção livre vazia (pilha, espaçamentos do componente). */
export function createLandingSection(tipo: string, blocos: LandingBlock[] = [], options: { id?: string; rotuloMenu?: string | null } = {}): LandingSection {
    return {
        id: options.id ?? newLandingId("s"),
        tipo,
        visivel: true,
        rotuloMenu: options.rotuloMenu ?? null,
        layout: { modo: "pilha", colunas: emptyResponsive() },
        espacamento: emptySectionSpacing(),
        blocos,
    }
}

function renewItemIds(value: unknown): unknown {
    if (Array.isArray(value)) return value.map((item) => (item && typeof item === "object" && typeof (item as { id?: unknown }).id === "string" ? { ...(renewItemIds(item) as object), id: newLandingId("i") } : renewItemIds(item)))
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, renewItemIds(child)]))
    return value
}

/** Cópia do bloco com ids novos (o dele e os dos itens das listas): "Duplicar". */
export function duplicateLandingBlock(block: LandingBlock): LandingBlock {
    const copy = structuredClone(block)
    return { ...copy, id: newLandingId("b"), origem: copy.origem === "fabrica" ? "pessoa" : copy.origem, conteudo: renewItemIds(copy.conteudo) as Record<string, unknown> }
}

/** Espaçamento "Padrão" de um bloco: o do conteúdo de fábrica (ou o da seção, para blocos que não são de fábrica). */
export function factoryBlockSpacing(model: LandingKitModel, blockId: string): LandingBlockSpacing {
    return structuredClone(findBlock(model.fabrica, blockId)?.block.espacamento ?? emptyBlockSpacing())
}

/** Espaçamento "Padrão" de uma seção (o de fábrica ou o do componente). */
export function factorySectionSpacing(model: LandingKitModel, sectionId: string): LandingSectionSpacing {
    return structuredClone(findSection(model.fabrica, sectionId)?.section.espacamento ?? emptySectionSpacing())
}

/** Tipos de seção que ainda podem ser (re)adicionados: livres sempre; as únicas e obrigatórias só se faltarem. */
export function addableSectionTypes(model: LandingKitModel, doc: LandingDocument): string[] {
    const present = new Set(doc.secoes.map((section) => section.tipo))
    return Object.values(model.secoes)
        .filter((type) => !type.posicao && !type.obrigatoria && !((type.unica ?? false) && present.has(type.tipo)))
        .map((type) => type.tipo)
}
