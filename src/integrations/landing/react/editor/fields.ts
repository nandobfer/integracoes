import type { LandingBlock, LandingDocument, LandingFieldDef, LandingKitModel } from "../../document/definition"
import { readLandingPath } from "../../document/ops"
import { findBlock, sectionLabel } from "../../document/rules"

/** Campos de um bloco a partir do caminho (`titulo`, `itens.#id.texto`) e os rótulos do contorno. Módulo PURO. */

export function fieldDefFor(model: LandingKitModel, tipo: string, path: string): LandingFieldDef | null {
    const segments = path.split(".")
    let fields: readonly LandingFieldDef[] = model.blocos[tipo]?.fields ?? []
    let found: LandingFieldDef | null = null
    for (let i = 0; i < segments.length; i++) {
        const segment = segments[i]
        if (segment.startsWith("#")) continue
        found = fields.find((field) => field.path === segment) ?? null
        if (!found) return null
        if (found.kind === "lista") fields = found.campos
    }
    return found
}

/** O campo pode ficar vazio? (os de texto obrigatório voltam ao anterior). */
export function fieldAllowsEmpty(def: LandingFieldDef | null): boolean {
    return Boolean(def && def.kind === "texto" && def.opcional)
}

export function readField(block: LandingBlock, path: string): string {
    try {
        const value = readLandingPath(block.conteudo, path)
        return typeof value === "string" ? value : ""
    } catch {
        return ""
    }
}

/** "Título · Início", "Cartão 2 de Recursos". */
export function targetLabel(model: LandingKitModel, doc: LandingDocument, blockId: string, field?: string | null): string {
    const found = findBlock(doc, blockId)
    if (!found) return "Elemento"
    const type = model.blocos[found.block.tipo]
    const section = sectionLabel(model, found.section)
    if (field) {
        const match = /^([A-Za-z]+)\.#([^.]+)/.exec(field)
        if (match) {
            const list = type?.fields.find((def) => def.path === match[1])
            const items = found.block.conteudo[match[1]]
            const index = Array.isArray(items) ? items.findIndex((item) => (item as { id?: unknown }).id === match[2]) : -1
            if (list?.kind === "lista" && index >= 0) return `${list.itemLabel} ${index + 1} de ${section}`
        }
    }
    const name = found.block.tipo === "slot" ? `Slot "${String(found.block.conteudo.nome ?? "")}"` : (type?.label ?? found.block.tipo)
    return `${name} · ${section}`
}

/** Primeiro campo de texto do bloco (o "Editar" do menu). */
export function firstTextField(model: LandingKitModel, block: LandingBlock): string | null {
    const def = model.blocos[block.tipo]?.fields.find((field) => field.kind === "texto")
    return def ? def.path : null
}

/** O bloco tem conteúdo (remover pede confirmação)? */
export function blockHasContent(block: LandingBlock): boolean {
    const walk = (value: unknown): boolean => {
        if (typeof value === "string") return value.trim().length > 0
        if (Array.isArray(value)) return value.some(walk)
        if (value && typeof value === "object") return Object.values(value).some(walk)
        return false
    }
    return walk(block.conteudo)
}
