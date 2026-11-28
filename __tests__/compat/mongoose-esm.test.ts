import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, resolve } from "node:path"
import { describe, expect, it } from "vitest"

/**
 * O Mongoose é CJS: no ESM do Node (o app consumindo o `dist` sem bundler, como o Vitest), `models` e `model` não
 * saem como export nomeado e o import quebra o carregamento do módulo. Use `import mongoose from "mongoose"`.
 */

const ROOT = resolve(__dirname, "../../src")
const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : /\.tsx?$/.test(name) ? [join(dir, name)] : []))
const NAMED = /^\s*import\s+(?:mongoose\s*,\s*)?\{([^}]*)\}\s*from\s*"mongoose"/gm

describe("mongoose no ESM", () => {
    it("nenhum arquivo importa `models` ou `model` como export nomeado", () => {
        const offenders: string[] = []
        for (const file of files(ROOT)) {
            for (const match of readFileSync(file, "utf8").matchAll(NAMED)) {
                const names = match[1]!.split(",").map((part) => part.trim()).filter((part) => !part.startsWith("type "))
                if (names.some((name) => name === "models" || name === "model")) offenders.push(file.slice(ROOT.length + 1))
            }
        }
        expect(offenders).toEqual([])
    })
})
