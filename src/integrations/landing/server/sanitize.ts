import sanitizeHtml from "sanitize-html"
import { LANDING_SLOT_TYPE, type LandingDocument } from "../document/model"

/**
 * Sanitizador dos slots de código (SOMENTE servidor). A MESMA regra vale ao salvar no rascunho, ao publicar e ao
 * renderizar a página pública, para o HTML digitado pela pessoa e para o gerado pela IA:
 * - proibidos: `script`, `iframe`, `object`, `embed`, atributos `on*`, links `javascript:` e `style` com `url()`,
 *   `expression` ou `@import`;
 * - classes do Tailwind passam, menos as que tentam escapar do CSS (`<`, `>`, `\`, `url(`, `expression`).
 */

const TAGS = [
    "div", "section", "article", "aside", "header", "footer", "nav", "main",
    "h1", "h2", "h3", "h4", "h5", "h6", "p", "span", "strong", "em", "b", "i", "u", "s", "small", "mark", "sub", "sup", "br", "hr",
    "ul", "ol", "li", "dl", "dt", "dd", "blockquote", "q", "cite", "figure", "figcaption", "img", "picture", "a",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "code", "pre", "abbr", "time", "address", "details", "summary",
    "svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon",
]

const SVG_ATTRIBUTES = ["viewbox", "viewBox", "d", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2", "width", "height", "points", "xmlns", "transform", "opacity", "fill-rule", "clip-rule"]

const FORBIDDEN_CLASS = /[<>\\"']|url\(|expression|@import|javascript:/i
const FORBIDDEN_STYLE = /url\s*\(|expression\s*\(|@import|javascript:|behavior\s*:|-moz-binding/i
const UPLOADED_IMAGE = /^\/api\/integrations\/landing\/imagens\/[A-Za-z0-9_-]+$/

function cleanClass(value: string, refused: Set<string>): string {
    return value
        .split(/\s+/)
        .filter((name) => {
            if (!name) return false
            if (FORBIDDEN_CLASS.test(name)) {
                refused.add(name)
                return false
            }
            return true
        })
        .join(" ")
}

function options(refused: Set<string>): sanitizeHtml.IOptions {
    return {
        allowedTags: TAGS,
        allowedAttributes: {
            "*": ["class", "id", "title", "role", "aria-*", "data-*", "style", "lang", "dir"],
            a: ["href", "target", "rel"],
            img: ["src", "alt", "width", "height", "loading", "decoding"],
            time: ["datetime"],
            td: ["colspan", "rowspan"],
            th: ["colspan", "rowspan", "scope"],
            ol: ["start", "reversed"],
            details: ["open"],
            svg: SVG_ATTRIBUTES,
            g: SVG_ATTRIBUTES,
            path: SVG_ATTRIBUTES,
            circle: SVG_ATTRIBUTES,
            ellipse: SVG_ATTRIBUTES,
            rect: SVG_ATTRIBUTES,
            line: SVG_ATTRIBUTES,
            polyline: SVG_ATTRIBUTES,
            polygon: SVG_ATTRIBUTES,
        },
        allowedSchemes: ["http", "https", "mailto", "tel"],
        allowedSchemesByTag: { img: ["https"] },
        allowProtocolRelative: false,
        allowedSchemesAppliedToAttributes: ["href", "src"],
        parseStyleAttributes: false,
        disallowedTagsMode: "discard",
        nonTextTags: ["script", "style", "textarea", "option", "noscript", "iframe", "object", "embed", "template"],
        transformTags: {
            "*": (tagName, attribs) => {
                const next: Record<string, string> = { ...attribs }
                if (next.class !== undefined) next.class = cleanClass(next.class, refused)
                if (next.style !== undefined && FORBIDDEN_STYLE.test(next.style)) delete next.style
                if (tagName === "img" && next.src !== undefined && !/^https:\/\//i.test(next.src) && !UPLOADED_IMAGE.test(next.src)) delete next.src
                return { tagName, attribs: next }
            },
        },
    }
}

/** Itens proibidos encontrados no código (para a mensagem de recusa). */
export function forbiddenSlotContent(html: string): string[] {
    const found = new Set<string>()
    if (/<\s*script\b/i.test(html)) found.add("script")
    if (/<\s*(iframe|frame)\b/i.test(html)) found.add("iframe")
    if (/<\s*object\b/i.test(html)) found.add("object")
    if (/<\s*embed\b/i.test(html)) found.add("embed")
    if (/<\s*style\b/i.test(html)) found.add("bloco <style>")
    if (/\son[a-z]+\s*=/i.test(html)) found.add("atributos on…")
    if (/javascript\s*:/i.test(html)) found.add("links javascript:")
    if (/style\s*=\s*("[^"]*"|'[^']*')/i.test(html) && [...html.matchAll(/style\s*=\s*("([^"]*)"|'([^']*)')/gi)].some((match) => FORBIDDEN_STYLE.test(match[2] ?? match[3] ?? ""))) found.add("style com url(), expression ou @import")
    return [...found]
}

export interface SlotSanitizeResult {
    html: string
    /** Itens proibidos que foram retirados. */
    proibidos: string[]
    /** Classes recusadas (tentam escapar do CSS). */
    classesRecusadas: string[]
    /** O sanitizador mudou o código (tags ou atributos fora da lista). */
    alterado: boolean
}

export function sanitizeSlotHtml(html: string): SlotSanitizeResult {
    const refused = new Set<string>()
    const clean = sanitizeHtml(html, options(refused)).trim()
    const normalized = sanitizeHtml(html, { allowedTags: false, allowedAttributes: false, allowVulnerableTags: true }).trim()
    return { html: clean, proibidos: forbiddenSlotContent(html), classesRecusadas: [...refused], alterado: clean !== normalized }
}

/** Mensagem de recusa (vazia = código aceito como está). */
export function slotRefusalMessage(result: SlotSanitizeResult): string | null {
    const parts: string[] = []
    if (result.proibidos.length) parts.push(`conteúdo proibido (${result.proibidos.join(", ")})`)
    if (result.classesRecusadas.length) parts.push(`classes não permitidas (${result.classesRecusadas.slice(0, 5).join(" ")})`)
    if (!parts.length && result.alterado) parts.push("tags ou atributos fora da lista permitida")
    return parts.length ? `O código do slot tem ${parts.join(" e ")}. Remova e tente de novo.` : null
}

/** Documento com todos os slots sanitizados (leitura pública e publicação). */
export function sanitizeDocumentSlots(doc: LandingDocument): LandingDocument {
    let changed = false
    const secoes = doc.secoes.map((section) => ({
        ...section,
        blocos: section.blocos.map((block) => {
            if (block.tipo !== LANDING_SLOT_TYPE || typeof block.conteudo.html !== "string") return block
            const html = sanitizeSlotHtml(block.conteudo.html).html
            if (html === block.conteudo.html) return block
            changed = true
            return { ...block, conteudo: { ...block.conteudo, html } }
        }),
    }))
    return changed ? { ...doc, secoes } : doc
}
