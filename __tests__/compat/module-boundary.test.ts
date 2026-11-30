import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { describe, expect, it } from "vitest"

/**
 * Fronteira dos módulos da ZC-71 (`/fx-ptax`, `/models-dev`, `/exa`, `/auth`, `/perfix`, `/termos`, `/tema`,
 * `/pagamentos`, `/engramind`; `/planos`, `/landing` e `/guias` desde a 0.9.0): a definição pura (`index.ts`) e a parte de tela (`react.tsx` e o que ela importa
 * dentro do módulo) nunca alcançam código de servidor — Node, Mongoose, o runtime/servidor da lib, o `server.ts` do
 * módulo ou o lado servidor do Engramind. Um import desses levaria segredo/infra para o pacote do navegador (e, no
 * Next, quebra o build quando um arquivo de servidor importa um `"use client"`).
 */

const ROOT = resolve(__dirname, "../../src/integrations")
const MODULES = ["fx-ptax", "models-dev", "exa", "auth", "perfix", "termos", "tema", "pagamentos", "engramind", "planos", "landing", "guias"] as const
const FORBIDDEN = [/^node:/, /^mongoose$/, /^@engramind\/client\/server$/, /(^|\/)server(\/|$)/, /\/server\.ts$/, /\/models?\//, /(^|\/)model$/]

function importsOf(file: string): string[] {
    const source = readFileSync(file, "utf8")
    return [...source.matchAll(/^\s*(?:import|export)\s+(?:type\s+)?[^"']*?from\s+["']([^"']+)["']|^\s*import\s+["']([^"']+)["']/gm)]
        .filter((match) => !/^\s*(?:import|export)\s+type\s/.test(match[0]))
        .map((match) => match[1] ?? match[2]!)
}

/** Arquivos do próprio módulo alcançados a partir de `entry` (imports relativos dentro da pasta do módulo). */
function reachable(entry: string, moduleDir: string): Map<string, string[]> {
    const seen = new Map<string, string[]>()
    const visit = (file: string) => {
        if (seen.has(file)) return
        const specs = importsOf(file)
        seen.set(file, specs)
        for (const spec of specs) {
            if (!spec.startsWith(".")) continue
            const base = resolve(dirname(file), spec)
            if (!base.startsWith(moduleDir)) continue
            for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) {
                try {
                    readFileSync(candidate)
                    visit(candidate)
                    break
                } catch {
                    /* tenta o próximo */
                }
            }
        }
    }
    visit(entry)
    return seen
}

function offenders(entry: string, moduleDir: string): string[] {
    const out: string[] = []
    for (const [file, specs] of reachable(entry, moduleDir)) for (const spec of specs) if (FORBIDDEN.some((pattern) => pattern.test(spec))) out.push(`${file.slice(ROOT.length + 1)} → ${spec}`)
    return out
}

describe("fronteira de imports dos módulos", () => {
    for (const name of MODULES) {
        const dir = join(ROOT, name)
        it(`${name}: a definição pura não importa servidor`, () => {
            expect(offenders(join(dir, "index.ts"), dir)).toEqual([])
        })
        it(`${name}: a parte de tela não importa servidor`, () => {
            let entry: string | null = null
            for (const candidate of ["react.tsx", "react.ts"]) {
                try {
                    readFileSync(join(dir, candidate))
                    entry = join(dir, candidate)
                    break
                } catch {
                    /* sem tela */
                }
            }
            if (!entry) return
            expect(offenders(entry, dir)).toEqual([])
        })
    }

    it("o detector pega um import proibido (prova por mutação)", () => {
        expect(FORBIDDEN.some((pattern) => pattern.test("./server"))).toBe(true)
        expect(FORBIDDEN.some((pattern) => pattern.test("../../server/runtime"))).toBe(true)
        expect(FORBIDDEN.some((pattern) => pattern.test("@engramind/client/server"))).toBe(true)
        expect(FORBIDDEN.some((pattern) => pattern.test("./model"))).toBe(true)
        expect(FORBIDDEN.some((pattern) => pattern.test("../../react/runtime"))).toBe(false)
    })
})
