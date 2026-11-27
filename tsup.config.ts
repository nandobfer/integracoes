import { readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { defineConfig, type Options } from "tsup"
import pkg from "./package.json"

/**
 * ESM + tipos. Dois blocos, como no `@engramind/client`:
 * - **servidor/puro** (`platform: "node"`): os subpaths principais e cada módulo puro ou de servidor;
 * - **cliente** (`platform: "browser"`, banner `"use client"`): as entradas React e cada módulo de UI.
 *
 * Além dos subpaths principais, todo módulo de `src/` sai em `dist/modules/<caminho>` (export
 * `./modules/*`): os apps importam um módulo específico (ex.: `@nandobfer/integracoes/modules/integrations/ia/ai/stream`)
 * e os testes deles podem fazer `vi.mock` desse módulo.
 *
 * O bloco cliente NÃO embute os módulos puros: importa-os do bloco servidor pelo próprio nome do
 * pacote. Assim o estado de módulo (ex.: `configureIa`) é um só para o app e para os componentes.
 * Dependências de par nunca entram no bundle.
 */

const external = [...Object.keys((pkg as { peerDependencies?: Record<string, string> }).peerDependencies ?? {}), /^node:/, /^@ai-sdk\//, /^@aws-sdk\//, /^@radix-ui\//, /^@xterm\//, "react/jsx-runtime", /^next(\/|$)/]

const SRC = resolve("src")
const SERVER_PACKAGES = new Set(["mongoose", "ai", "pusher", "nodemailer", "ai-sdk-provider-opencode-sdk", "next/server"])
const CLIENT_PACKAGES = new Set(["react", "react-dom", "framer-motion", "sonner", "@tanstack/react-query", "recharts", "pusher-js", "react-hook-form", "@hookform/resolvers/zod", "cmdk", "react-markdown", "react-day-picker"])

type Kind = "pure" | "server" | "client"

function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) return walk(path)
        return /\.tsx?$/.test(name) && !name.endsWith(".d.ts") ? [path] : []
    })
}

function resolveFile(base: string): string | null {
    for (const ext of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
        try {
            if (statSync(base + ext).isFile()) return base + ext
        } catch {
            // segue
        }
    }
    return null
}

const kinds = new Map<string, Set<Kind>>()

/** Ambiente de cada arquivo pelas importações (transitivas): cliente, servidor ou puro. */
function kindsOf(file: string, stack: ReadonlySet<string> = new Set()): Set<Kind> {
    const cached = kinds.get(file)
    if (cached) return cached
    if (stack.has(file)) return new Set()
    const source = readFileSync(file, "utf8")
    const rel = relative(SRC, file)
    const found = new Set<Kind>()
    if (/^\s*["']use client["']/.test(source) || file.endsWith(".tsx") || rel.startsWith("react/")) found.add("client")
    if (/^(server|mongoose|testing)\//.test(rel)) found.add("server")
    const next = new Set(stack).add(file)
    for (const match of source.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+"([^"]+)"/g)) {
        const spec = match[1]!
        if (spec.startsWith(".")) {
            const target = resolveFile(resolve(dirname(file), spec))
            if (target) for (const kind of kindsOf(target, next)) found.add(kind)
        } else if (spec.startsWith("node:") || spec.startsWith("@ai-sdk/") || spec.startsWith("@aws-sdk/") || SERVER_PACKAGES.has(spec)) found.add("server")
        else if (CLIENT_PACKAGES.has(spec) || /^(@radix-ui|@dnd-kit|next\/link|next\/navigation|@tanstack\/react-virtual|@xterm\/)/.test(spec)) found.add("client")
    }
    kinds.set(file, found)
    return found
}

function kindOf(file: string): Kind {
    const found = kindsOf(file)
    if (found.has("client") && found.has("server")) throw new Error(`Módulo mistura cliente e servidor: ${relative(SRC, file)}`)
    return found.has("client") ? "client" : found.has("server") ? "server" : "pure"
}

const moduleName = (file: string) => `modules/${relative(SRC, file).replace(/\.tsx?$/, "")}`
const files = walk(SRC)
const moduleEntries = (wanted: (kind: Kind) => boolean) => Object.fromEntries(files.filter((file) => wanted(kindOf(file))).map((file) => [moduleName(file), file]))

const mainServerEntries = {
    index: "src/index.ts",
    "server/index": "src/server/index.ts",
    "mongoose/index": "src/mongoose/index.ts",
    "testing/index": "src/testing/index.ts",
    "pusher/index": "src/integrations/pusher/index.ts",
    "pusher/server": "src/integrations/pusher/server.ts",
    "smtp/index": "src/integrations/smtp/index.ts",
    "smtp/server": "src/integrations/smtp/server.ts",
    "storage-s3/index": "src/integrations/storage-s3/index.ts",
    "storage-s3/server": "src/integrations/storage-s3/server.ts",
    "github/index": "src/integrations/github/index.ts",
    "github/server": "src/integrations/github/server.ts",
    "crons/index": "src/integrations/crons/index.ts",
    "crons/server": "src/integrations/crons/server.ts",
    "internal-api/index": "src/integrations/internal-api/index.ts",
    "internal-api/server": "src/integrations/internal-api/server.ts",
    "ia/index": "src/integrations/ia/index.ts",
    "ia/server": "src/integrations/ia/server.ts",
}
const serverEntries = { ...mainServerEntries, ...moduleEntries((kind) => kind !== "client") }

const mainClientEntries = {
    "react/index": "src/react/index.ts",
    "pusher/react": "src/integrations/pusher/react.ts",
    "crons/react": "src/integrations/crons/react.tsx",
    "internal-api/react": "src/integrations/internal-api/react.tsx",
    "ia/react": "src/integrations/ia/react.tsx",
}
const clientEntries = { ...mainClientEntries, ...moduleEntries((kind) => kind === "client") }

/** No bloco cliente, módulos puros vêm do bloco servidor (`@nandobfer/integracoes/modules/...`). */
const pureFromServerBlock: NonNullable<Options["esbuildPlugins"]>[number] = {
    name: "pure-from-server-block",
    setup(build) {
        build.onResolve({ filter: /^\./ }, (args) => {
            if (!args.importer.startsWith(SRC)) return undefined
            const target = resolveFile(resolve(args.resolveDir, args.path))
            if (!target || kindOf(target) !== "pure") return undefined
            return { path: `${pkg.name}/${moduleName(target)}`, external: true }
        })
    },
}

export default defineConfig([
    {
        entry: serverEntries,
        format: ["esm"],
        // Tipos dos subpaths principais aqui; os de `modules/*` saem do `tsc -p tsconfig.modules.json` (um arquivo por módulo).
        dts: { entry: mainServerEntries },
        clean: true,
        sourcemap: false,
        splitting: true,
        treeshake: true,
        target: "es2022",
        platform: "node",
        external,
    },
    {
        entry: clientEntries,
        format: ["esm"],
        dts: { entry: mainClientEntries },
        sourcemap: false,
        splitting: true,
        // Sem treeshake (rollup): ele descarta as diretivas e o banner "use client" sumiria.
        treeshake: false,
        target: "es2022",
        platform: "browser",
        external: [...external, new RegExp(`^${pkg.name.replace("/", "\\/")}\\/modules\\/`)],
        esbuildPlugins: [pureFromServerBlock],
        banner: { js: '"use client";' },
    },
])
