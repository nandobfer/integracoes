import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import path from "node:path"
import { landingDocumentClasses } from "../document/classes"
import type { LandingDocument, LandingKitModel } from "../document/model"

/**
 * CSS compilado no servidor (SOMENTE servidor): o Tailwind 4 do app, com os tokens do tema dele (arquivo de entrada
 * do app), gera só as classes que o documento usa (tokens escolhidos no editor + classes dos slots). Resultado com
 * cache por hash (memória e o `LandingCssStore` do app). Classe que não gera estilo vira aviso.
 */

export interface LandingCssStore {
    get(hash: string): Promise<string | null>
    put(hash: string, css: string): Promise<void>
}

export interface LandingCssResult {
    hash: string
    css: string
    /** Classes dos slots que não geram estilo. */
    classesInvalidas: string[]
}

export interface LandingCssCompiler {
    compile(doc: LandingDocument): Promise<LandingCssResult>
}

interface TailwindModule {
    compile(css: string, options: { base: string; loadStylesheet: (id: string, base: string) => Promise<{ path: string; base: string; content: string }> }): Promise<{ build(candidates: string[]): string }>
    __unstable__loadDesignSystem(css: string, options: { base: string; loadStylesheet: (id: string, base: string) => Promise<{ path: string; base: string; content: string }> }): Promise<{ candidatesToCss(candidates: string[]): (string | null)[] }>
}

export interface LandingCssCompilerOptions {
    /** Arquivo CSS de entrada do app (importa `tailwindcss/theme.css`, `tailwindcss/utilities.css` e os tokens). */
    entry: string
    /** Kit do app (blocos posicionados pela própria seção geram menos classes). */
    model?: Pick<LandingKitModel, "secoes">
    /** Diretório de onde resolver o `tailwindcss` (padrão: a raiz do processo, onde fica o `node_modules` do app). */
    root?: string
    store?: LandingCssStore
}

const MEMORY_MAX = 50

/** Escapa o fechamento de `<style>` para o CSS ir inline no HTML do servidor. */
export const inlineSafeCss = (css: string) => css.replace(/<\/(style)/gi, "<\\/$1").replace(/<!--/g, "<\\!--")

export function createLandingCssCompiler(options: LandingCssCompilerOptions): LandingCssCompiler {
    const root = options.root ?? process.cwd()
    const appRequire = createRequire(path.join(root, "package.json"))
    let tailwind: TailwindModule | null = null
    let tailwindDir = ""
    const memory = new Map<string, LandingCssResult>()
    let entryCache: { content: string; hash: string } | null = null
    let designSystem: Promise<{ candidatesToCss(candidates: string[]): (string | null)[] }> | null = null

    const load = () => {
        if (!tailwind) {
            tailwindDir = path.dirname(appRequire.resolve("tailwindcss/package.json"))
            tailwind = appRequire("tailwindcss") as TailwindModule
        }
        return tailwind
    }
    const loadStylesheet = async (id: string, base: string) => {
        const file = id === "tailwindcss" ? path.join(tailwindDir, "index.css") : id.startsWith("tailwindcss/") ? path.join(tailwindDir, id.slice("tailwindcss/".length)) : path.resolve(base, id)
        return { path: file, base: path.dirname(file), content: await readFile(file, "utf8") }
    }
    const entry = async () => {
        if (!entryCache) {
            const content = await readFile(options.entry, "utf8")
            entryCache = { content, hash: createHash("sha256").update(content).digest("hex").slice(0, 16) }
        }
        return entryCache
    }

    return {
        async compile(doc) {
            const { all, slots } = landingDocumentClasses(doc, options.model)
            const source = await entry()
            const hash = createHash("sha256").update(source.hash).update("\n").update(all.join(" ")).digest("hex").slice(0, 32)
            const cached = memory.get(hash)
            if (cached) return cached
            const tw = load()
            const base = path.dirname(options.entry)
            designSystem ??= tw.__unstable__loadDesignSystem(source.content, { base, loadStylesheet })
            const validity = slots.length ? (await designSystem).candidatesToCss(slots) : []
            const classesInvalidas = slots.filter((_, index) => !validity[index])
            let css = await options.store?.get(hash)
            if (!css) {
                const compiler = await tw.compile(source.content, { base, loadStylesheet })
                css = inlineSafeCss(compiler.build(all))
                await options.store?.put(hash, css)
            }
            const result = { hash, css, classesInvalidas }
            memory.set(hash, result)
            if (memory.size > MEMORY_MAX) memory.delete(memory.keys().next().value as string)
            return result
        },
    }
}
