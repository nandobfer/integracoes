/**
 * Testes portados do Opex: runtime de servidor e de tela ligados às pontes `@/lib/*`
 * (`opex-runtime-core.ts`) e o `render`/`renderHook` da Testing Library já dentro do
 * `IntegrationsProvider` e de um `QueryClientProvider` (no Opex, os dois ficam no layout do app).
 */
import type { ReactNode } from "react"
import { vi } from "vitest"
import { opexTestRegistry, testClientApi, testClientRealtime } from "./opex-runtime-core"

vi.mock("@testing-library/react", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@testing-library/react")>()
    const [{ QueryClient, QueryClientProvider }, { IntegrationsProvider }] = await Promise.all([import("@tanstack/react-query"), import("../../src/react/provider")])
    function Wrapper({ children }: { children: ReactNode }) {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
        return (
            <QueryClientProvider client={client}>
                <IntegrationsProvider registry={opexTestRegistry} api={testClientApi()} realtime={testClientRealtime()}>
                    {children}
                </IntegrationsProvider>
            </QueryClientProvider>
        )
    }
    const withWrapper = <O extends { wrapper?: unknown } | undefined>(options: O) => (options?.wrapper ? options : { ...options, wrapper: Wrapper })
    return {
        ...actual,
        render: ((ui: Parameters<typeof actual.render>[0], options?: Parameters<typeof actual.render>[1]) => actual.render(ui, withWrapper(options) as never)) as typeof actual.render,
        renderHook: ((hook: (props: unknown) => unknown, options?: Record<string, unknown>) => actual.renderHook(hook, withWrapper(options) as never)) as typeof actual.renderHook,
    }
})
