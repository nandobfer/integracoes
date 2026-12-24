import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/** O SDK funciona sem a central: nenhuma entrada principal alcança outra pasta da biblioteca nem dependência opcional. */

const ROOT = resolve('src/integrations/telemetria')

function graph(entry: string): { files: Set<string>; packages: Set<string> } {
  const files = new Set<string>()
  const packages = new Set<string>()
  const visit = (file: string) => {
    if (files.has(file)) return
    files.add(file)
    for (const [, spec] of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)) {
      if (!spec.startsWith('.')) {
        packages.add(spec)
        continue
      }
      const base = resolve(dirname(file), spec)
      const target = ['.ts', '.tsx', '/index.ts'].map((suffix) => base + suffix).find((path) => existsSync(path) && statSync(path).isFile())
      if (!target) throw new Error(`Import sem destino: ${spec}`)
      visit(target)
    }
  }
  visit(resolve(ROOT, entry))
  return { files, packages }
}

describe('independência da central', () => {
  it.each([
    ['index.ts', ['zod']],
    ['browser.ts', []],
    ['react.tsx', ['react']],
    ['server.ts', ['node:http', 'zod']],
  ])('%s fica na própria pasta e usa só %j', (entry, packages) => {
    const found = graph(entry)
    expect([...found.packages].sort()).toEqual(packages)
    for (const file of found.files) {
      const path = relative(ROOT, file)
      expect(path.startsWith('..') || path.startsWith('integration'), path).toBe(false)
    }
  })
})
