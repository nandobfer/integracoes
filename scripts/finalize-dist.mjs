/**
 * Depois do `tsc -p tsconfig.build.json` (um arquivo por módulo, sem bundle):
 * - acrescenta a extensão `.js` (ou `/index.js`) aos imports relativos, para ESM no Node;
 * - põe `"use client"` no topo dos módulos de UI (os que importam React, outro módulo de UI ou
 *   ficam em `src/react/`), como o Next.js App Router espera numa biblioteca.
 *
 * Sem bundle, cada módulo existe uma vez só: o estado de módulo é único para o app e para a
 * biblioteca, e o `vi.mock` de um módulo da biblioteca (`@nandobfer/integracoes/modules/...`) vale
 * também para quem o importa por dentro dela.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"

const SRC = resolve("src")
const DIST = resolve("dist")
const SERVER_PACKAGES = new Set(["mongoose", "ai", "pusher", "nodemailer", "ai-sdk-provider-opencode-sdk", "next/server"])
const CLIENT_PACKAGES = new Set(["react", "react-dom", "framer-motion", "sonner", "@tanstack/react-query", "recharts", "pusher-js", "react-hook-form", "@hookform/resolvers/zod", "cmdk", "react-markdown", "react-day-picker"])

function walk(dir, filter) {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        return statSync(path).isDirectory() ? walk(path, filter) : filter(name) ? [path] : []
    })
}

function resolveSource(base) {
    for (const ext of [".ts", ".tsx", "/index.ts", "/index.tsx"]) if (existsSync(base + ext) && statSync(base + ext).isFile()) return base + ext
    return null
}

const kinds = new Map()
function kindsOf(file, stack = new Set()) {
    if (kinds.has(file)) return kinds.get(file)
    if (stack.has(file)) return new Set()
    const source = readFileSync(file, "utf8")
    const rel = relative(SRC, file)
    const found = new Set()
    if (/^\s*["']use client["']/.test(source) || file.endsWith(".tsx") || rel.startsWith("react/")) found.add("client")
    if (/^(server|mongoose|testing)\//.test(rel)) found.add("server")
    const next = new Set(stack).add(file)
    for (const match of source.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+"([^"]+)"/g)) {
        const spec = match[1]
        if (spec.startsWith(".")) {
            const target = resolveSource(resolve(dirname(file), spec))
            if (target) for (const kind of kindsOf(target, next)) found.add(kind)
        } else if (spec.startsWith("node:") || spec.startsWith("@ai-sdk/") || spec.startsWith("@aws-sdk/") || SERVER_PACKAGES.has(spec)) found.add("server")
        else if (CLIENT_PACKAGES.has(spec) || /^(@radix-ui|radix-ui$|@dnd-kit|next\/link|next\/navigation|@tanstack\/react-virtual|@xterm\/)/.test(spec)) found.add("client")
    }
    kinds.set(file, found)
    return found
}

let clientCount = 0
for (const sourceFile of walk(SRC, (name) => /\.tsx?$/.test(name) && !name.endsWith(".d.ts"))) {
    const found = kindsOf(sourceFile)
    if (found.has("client") && found.has("server")) throw new Error(`Módulo mistura cliente e servidor: ${relative(SRC, sourceFile)}`)
    const out = join(DIST, relative(SRC, sourceFile)).replace(/\.tsx?$/, ".js")
    let code = readFileSync(out, "utf8")
    code = code.replace(/((?:import|export)\s[^;]*?from\s*|import\(\s*|^import\s*)(["'])(\.{1,2}\/[^"']+)\2/gm, (whole, prefix, quote, spec) => {
        if (/\.(js|json|css)$/.test(spec)) return whole
        const base = resolve(dirname(out), spec)
        const withExt = existsSync(`${base}.js`) ? `${spec}.js` : existsSync(join(base, "index.js")) ? `${spec}/index.js` : null
        if (!withExt) throw new Error(`Import sem destino em ${relative(DIST, out)}: ${spec}`)
        return `${prefix}${quote}${withExt}${quote}`
    })
    if (found.has("client") && !/^\s*["']use client["']/.test(code)) {
        code = `"use client";\n${code}`
        clientCount++
    }
    writeFileSync(out, code)
}
process.stdout.write(`dist pronto: extensões nos imports relativos; "use client" acrescentado em ${clientCount} módulo(s).\n`)
