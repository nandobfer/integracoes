import { LANDING_SLOT_TYPE, type LandingBlock, type LandingDocument, type LandingKitModel, type LandingSection } from "./definition"
import { columnSpanClasses, gridColumnClasses, sizeClasses, spacingClasses, textStyleClasses } from "./tokens"

/**
 * Classes que o documento gera (módulo PURO). O renderizador usa estas funções e o compilador de CSS usa
 * `landingDocumentClasses`: as duas listas são, por construção, as mesmas.
 */

export function sectionPaddingClasses(section: LandingSection): string[] {
    return [...spacingClasses("pt", section.espacamento.topo), ...spacingClasses("pb", section.espacamento.base)]
}

/** Contêiner dos blocos: pilha (cada bloco recebe o espaço de cima) ou grade (colunas com `gap`). */
export function sectionLayoutClasses(section: LandingSection): string[] {
    if (section.layout.modo === "grade") return ["grid", ...gridColumnClasses({ base: section.layout.colunas.base ?? 1, lg: section.layout.colunas.lg }), ...spacingClasses("gap", section.espacamento.gap)]
    return ["flex", "flex-col"]
}

/** Classes do invólucro de cada bloco: espaço antes/depois (ou o espaço da seção, na pilha) e colunas na grade. */
export function blockWrapperClasses(section: LandingSection, block: LandingBlock, index: number, ownLayout = false): string[] {
    // `empty:hidden`: bloco que não tem o que mostrar (ex.: lista vazia) não deixa espaço sobrando.
    const out: string[] = ["min-w-0", "empty:hidden"]
    if (ownLayout) out.push(...spacingClasses("mt", block.espacamento.antes))
    else if (section.layout.modo === "grade") out.push(...columnSpanClasses(block.colunas), ...spacingClasses("mt", block.espacamento.antes))
    else {
        const explicit = block.espacamento.antes.base !== null || block.espacamento.antes.lg !== null
        out.push("w-full", ...spacingClasses("mt", explicit ? block.espacamento.antes : index > 0 ? section.espacamento.gap : { base: null, lg: null }))
    }
    out.push(...spacingClasses("mb", block.espacamento.depois))
    return out
}

export function blockTextClasses(block: LandingBlock): string[] {
    return textStyleClasses(block.estilo)
}

/** Classes dos campos de tamanho do bloco (`h-600`, `lg:w-1/2`), na ordem dos campos. */
export function blockSizeClasses(model: Pick<LandingKitModel, "blocos"> | undefined, block: LandingBlock): string[] {
    const fields = model?.blocos[block.tipo]?.fields ?? []
    return fields.flatMap((field) => (field.kind === "tamanho" ? sizeClasses(field.propriedade, block.conteudo[field.path]) : []))
}

/** Classes de UM campo de tamanho do bloco (o visual aplica no elemento que muda de tamanho). */
export function landingSizeClassName(model: Pick<LandingKitModel, "blocos">, block: LandingBlock, path: string): string {
    const field = model.blocos[block.tipo]?.fields.find((item) => item.path === path)
    return field?.kind === "tamanho" ? sizeClasses(field.propriedade, block.conteudo[path]).join(" ") : ""
}

const CLASS_ATTRIBUTE = /\sclass\s*=\s*("([^"]*)"|'([^']*)')/gi

/** Classes usadas no HTML de um slot. */
export function htmlClassNames(html: string): string[] {
    const out: string[] = []
    for (const match of html.matchAll(CLASS_ATTRIBUTE)) out.push(...(match[2] ?? match[3] ?? "").split(/\s+/).filter(Boolean))
    return out
}

/** Classes fixas do renderizador (já estão no CSS do app, que varre a biblioteca): não entram no CSS gerado. */
export const LANDING_STATIC_CLASSES: ReadonlySet<string> = new Set(["min-w-0", "empty:hidden", "w-full", "flex", "flex-col", "grid"])

export interface LandingDocumentClasses {
    /** Todas as classes (tokens + slots), sem repetição. */
    all: string[]
    /** Classes dos tokens escolhidos no editor (espaçamento, colunas, estilo de texto). */
    tokens: string[]
    /** Só as classes escritas nos slots (as que podem não existir). */
    slots: string[]
}

export function landingDocumentClasses(doc: LandingDocument, model?: Pick<LandingKitModel, "secoes" | "blocos">): LandingDocumentClasses {
    const all = new Set<string>()
    const tokens = new Set<string>()
    const slots = new Set<string>()
    const token = (name: string) => {
        all.add(name)
        if (!LANDING_STATIC_CLASSES.has(name)) tokens.add(name)
    }
    for (const section of doc.secoes) {
        for (const name of [...sectionPaddingClasses(section), ...sectionLayoutClasses(section)]) token(name)
        section.blocos.forEach((block, index) => {
            for (const name of [...blockWrapperClasses(section, block, index, Boolean(model?.secoes[section.tipo]?.arranjoProprio)), ...blockTextClasses(block), ...blockSizeClasses(model, block)]) token(name)
            if (block.tipo === LANDING_SLOT_TYPE && typeof block.conteudo.html === "string") {
                for (const name of htmlClassNames(block.conteudo.html)) {
                    all.add(name)
                    slots.add(name)
                }
            }
        })
    }
    return { all: [...all].sort(), tokens: [...tokens].sort(), slots: [...slots].sort() }
}
