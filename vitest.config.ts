import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

const src = (path: string) => fileURLToPath(new URL(`./src/${path}`, import.meta.url))
const compat = (path: string) => fileURLToPath(new URL(`./__tests__/compat/${path}`, import.meta.url))

/**
 * Os testes rodam contra as FONTES. Os aliases abaixo valem só aqui:
 * - `@nandobfer/integracoes[/subpath]` e `@nandobfer/integracoes/modules/*` → `src/` (os testes portados
 *   do Opex importam a biblioteca como o app importa);
 * - `@/lib/*` do Opex → pontes em `__tests__/compat/` (banco, auditoria, eventos, logger, cliente HTTP e
 *   realtime), ligadas ao runtime de teste por `__tests__/helpers/opex-runtime.ts`.
 */
export default defineConfig({
    resolve: {
        alias: [
            { find: /^@nandobfer\/integracoes\/modules\/(.*)$/, replacement: src("$1") },
            { find: /^@nandobfer\/integracoes\/(pusher|smtp|storage-s3|gotenberg|github|crons|internal-api|ia)$/, replacement: src("integrations/$1/index.ts") },
            { find: /^@nandobfer\/integracoes\/(pusher|smtp|storage-s3|gotenberg|github|crons|internal-api|ia)\/(server|react)$/, replacement: src("integrations/$1/$2") },
            { find: /^@nandobfer\/integracoes\/telemetria$/, replacement: src("integrations/telemetria/index.ts") },
            { find: /^@nandobfer\/integracoes\/telemetria\/integration$/, replacement: src("integrations/telemetria/integration/index.ts") },
            { find: /^@nandobfer\/integracoes\/telemetria\/(browser|react|server|integration\/server)$/, replacement: src("integrations/telemetria/$1") },
            { find: /^@nandobfer\/integracoes\/(server|mongoose|react|testing)$/, replacement: src("$1/index.ts") },
            { find: /^@nandobfer\/integracoes$/, replacement: src("index.ts") },
            { find: /^@\/lib\/db$/, replacement: compat("db.ts") },
            { find: /^@\/lib\/audit\/record$/, replacement: compat("audit.ts") },
            { find: /^@\/lib\/pusher\/channels$/, replacement: compat("channels.ts") },
            { find: /^@\/lib\/logger$/, replacement: compat("logger.ts") },
            { find: /^@\/lib\/api$/, replacement: compat("api.ts") },
            { find: /^@\/lib\/pusher\/client$/, replacement: compat("pusher-client.ts") },
        ],
    },
    test: {
        globals: true,
        maxWorkers: "100%",
        projects: [
            {
                extends: true,
                test: {
                    name: "unit",
                    include: ["__tests__/**/*.test.{ts,tsx}"],
                    exclude: ["__tests__/**/*.browser.test.{ts,tsx}"],
                    environment: "node",
                    setupFiles: ["__tests__/setup.ts"],
                },
            },
            {
                // Leiaute real (largura, transbordamento): Chromium com o CSS do Tailwind gerado das fontes. O happy-dom
                // não calcula leiaute. Requer `pnpm exec playwright install chromium`.
                extends: true,
                plugins: [tailwindcss()],
                // Pré-otimizadas na partida: descobertas no meio da execução, o Vite recarrega o teste e uma segunda cópia do
                // React quebra os seguintes ("Cannot read properties of null (reading 'useContext')").
                optimizeDeps: { include: ["next/navigation", "next/navigation.js", "next/link", "next/link.js", "framer-motion", "react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime"] },
                test: {
                    name: "browser",
                    include: ["__tests__/**/*.browser.test.{ts,tsx}"],
                    browser: { enabled: true, headless: true, provider: playwright(), instances: [{ browser: "chromium" }] },
                },
            },
        ],
    },
})
