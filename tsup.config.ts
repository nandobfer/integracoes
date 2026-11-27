import { defineConfig } from "tsup"
import pkg from "./package.json"

/**
 * ESM + tipos, um arquivo por subpath. As entradas React (a principal e as `react` de cada integração) levam `"use client"` no topo
 * (Next.js App Router); as demais são puras ou só de servidor. Dependências de par nunca entram no
 * bundle.
 */

const external = [...Object.keys((pkg as { peerDependencies?: Record<string, string> }).peerDependencies ?? {}), /^node:/, /^@ai-sdk\//, /^@aws-sdk\//, /^@radix-ui\//, /^@xterm\//, "react/jsx-runtime", /^next(\/|$)/]

const serverEntries = {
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

const clientEntries = {
    "react/index": "src/react/index.ts",
    "pusher/react": "src/integrations/pusher/react.ts",
    "crons/react": "src/integrations/crons/react.tsx",
    "internal-api/react": "src/integrations/internal-api/react.tsx",
    "ia/react": "src/integrations/ia/react.tsx",
}

export default defineConfig([
    {
        entry: serverEntries,
        format: ["esm"],
        dts: true,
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
        dts: true,
        sourcemap: false,
        splitting: true,
        // Sem treeshake (rollup): ele descarta as diretivas e o banner "use client" sumiria.
        treeshake: false,
        target: "es2022",
        platform: "browser",
        external,
        banner: { js: '"use client";' },
    },
])
