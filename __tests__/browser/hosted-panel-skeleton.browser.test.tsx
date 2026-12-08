import "./tailwind.css"

import type { ReactNode } from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { page } from "vitest/browser"
import { cleanup, render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { MotionGlobalConfig } from "framer-motion"
import { createIntegrationRegistry } from "../../src/core/registry"
import type { IntegrationDetailDto } from "../../src/core/dto"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { aiCostIntegrations, aiIntegrationList } from "../../src/integrations/ia"
import { HostedIntegrationPanel } from "../../src/react/central/detail/HostedIntegrationPanel"

/**
 * OPE-263: o skeleton da aba hospedada ocupa o mesmo espaço do painel carregado no Chromium real, com o CSS do Tailwind:
 * o card seguinte à Documentação da API (Campos públicos) e o rodapé ficam no mesmo lugar antes e depois da carga, em
 * tela estreita (o "Testar conexão" e o texto de ajuda do Swagger quebram linha) e larga.
 */

// O `next/link` real depende de `process` (Node); no navegador basta a âncora (CommonJS: o módulo é o componente).
vi.mock("next/link.js", () => {
    const Link = ({ href, children, ...props }: { href: string; children?: ReactNode }) => (
        <a href={href} {...props}>
            {children}
        </a>
    )
    return Object.assign(Link, { default: Link })
})

beforeAll(() => {
    MotionGlobalConfig.skipAnimations = true
})
afterEach(cleanup)

const registry = createIntegrationRegistry({ integrations: [...aiIntegrationList(), ...aiCostIntegrations({ inProvidersHub: true })] })

const saved = {
    id: "fx_ptax",
    definition: registry.require("fx_ptax"),
    publicValues: { baseUrl: "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata" },
    secrets: {},
    encryptionKeyConfigured: true,
    health: { status: "ok" },
    swaggerUrl: null,
    testable: true,
    updatedAt: "2026-12-08T15:00:00.000Z",
    capabilities: { edit: true, explore: true, test: true, logs: true, run: true, reveal: true },
} as unknown as IntegrationDetailDto

/** Sem configuração salva (valores padrão): o servidor não manda `updatedAt`. */
const defaults = { ...saved, updatedAt: undefined } as IntegrationDetailDto

async function measure(width: number, detail: IntegrationDetailDto) {
    await page.viewport(width, 900)
    document.body.style.margin = "0"
    let respond: (value: unknown) => void = () => undefined
    const get = vi.fn(() => new Promise((resolve) => (respond = resolve)))
    const api = { get, post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    const view = render(
        <main className="p-4">
            <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
                <IntegrationsProvider registry={registry} api={api}>
                    <HostedIntegrationPanel id="fx_ptax" />
                </IntegrationsProvider>
            </QueryClientProvider>
        </main>,
    )
    const positions = () => {
        const root = view.container.querySelector("main")!
        const cards = [...root.querySelectorAll<HTMLElement>(".bg-card")]
        const footer = root.querySelector<HTMLElement>(".border-t.pt-6")!
        return { cards: cards.map((card) => Math.round(card.getBoundingClientRect().top)), footer: Math.round(footer.getBoundingClientRect().top), heights: cards.map((card) => Math.round(card.getBoundingClientRect().height)) }
    }
    screen.getByRole("status", { name: "Carregando integração" })
    const before = positions()
    respond({ data: { data: detail } })
    await screen.findByDisplayValue("https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata")
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
    return { before, after: positions() }
}

describe("skeleton da aba hospedada: mesmo espaço do painel carregado", () => {
    for (const [label, detail] of [["com alteração salva", saved], ["sem configuração salva", defaults]] as const) for (const width of [360, 1024]) {
        it(`${width} px, ${label}: cards e rodapé não se movem quando os dados chegam`, async () => {
            const { before, after } = await measure(width, detail)
            expect(after.cards).toHaveLength(3)
            expect(before.cards).toHaveLength(3)
            for (let index = 0; index < 3; index++) {
                expect(Math.abs(after.cards[index]! - before.cards[index]!)).toBeLessThanOrEqual(1)
                expect(Math.abs(after.heights[index]! - before.heights[index]!)).toBeLessThanOrEqual(1)
            }
            expect(Math.abs(after.footer - before.footer)).toBeLessThanOrEqual(1)
        })
    }
})
