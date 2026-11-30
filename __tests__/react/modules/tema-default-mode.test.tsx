/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { framerMotionMock } from "../../helpers/framer-motion"
import { createIntegrationRegistry } from "../../../src/core/registry"
import { IntegrationsProvider } from "../../../src/react/provider"
import type { IntegrationsHttpClient } from "../../../src/react/runtime"
import { ThemeModeDefaultSync, ThemeSettingsCard, useThemeMode } from "../../../src/integrations/tema/react"
import { THEME_MODE_STORAGE_KEY } from "../../../src/integrations/tema/mode"

vi.mock("framer-motion", () => framerMotionMock())
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

/** Modo padrão do app no Tema: o card (opt-in pelo DTO) e o `ThemeModeDefaultSync` do layout. */

const assets = [{ id: "logo", label: "Logo", description: "Logo claro.", fallback: "/brand/logo.webp" }]
const baseSettings = { primaria: null, version: 2, assets: { logo: { url: "/brand/logo.webp", personalizado: false, atualizadoEm: null } } }

function setup(settings: unknown) {
    const patch = vi.fn(async (_url: string, body: unknown) => ({ data: { success: true, data: body } }))
    const api = { get: vi.fn(async () => ({ data: { success: true, data: settings } })), patch, post: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrap = (node: ReactNode) => (
        <QueryClientProvider client={client}>
            <IntegrationsProvider registry={createIntegrationRegistry({ integrations: [] })} api={api}>
                {node}
            </IntegrationsProvider>
        </QueryClientProvider>
    )
    return { wrap, patch }
}

const radio = (name: string) => screen.getByRole("radio", { name }) as HTMLButtonElement

afterEach(cleanup)

describe("card Modo padrão", () => {
    it("mostra as três opções com o valor salvo marcado; Salvar pede confirmação e envia o modo com a versão própria", async () => {
        const onSaved = vi.fn()
        const { wrap, patch } = setup({ ...baseSettings, modoPadrao: "dark", modoVersion: 5 })
        render(wrap(<ThemeSettingsCard options={{ defaultPrimary: "#7C3AED", assets, onSaved, preview: () => null }} />))
        await waitFor(() => expect(screen.getByText("Modo padrão")).toBeTruthy())
        expect(radio("Claro").textContent).toBe("Claro")
        expect(radio("Escuro").getAttribute("aria-checked")).toBe("true")
        expect(radio("Padrão do sistema").getAttribute("aria-checked")).toBe("false")
        const group = screen.getByRole("group", { name: "Modo padrão" })
        const save = () => Array.from(group.querySelectorAll("button")).find((button) => button.textContent === "Salvar")!
        expect(save().disabled).toBe(true)

        fireEvent.click(radio("Padrão do sistema"))
        expect(screen.getByText(/Acompanha o claro ou escuro do sistema operacional/)).toBeTruthy()
        fireEvent.click(save())
        fireEvent.click(await screen.findByRole("button", { name: "Aplicar modo" }))
        await waitFor(() => expect(patch).toHaveBeenCalledWith("/integrations/tema/mode", { modoPadrao: "system", version: 5 }))
        await waitFor(() => expect(onSaved).toHaveBeenCalled())
    })

    it("Desfazer volta ao salvo; só leitura desabilita as opções e esconde os botões", async () => {
        const { wrap } = setup({ ...baseSettings, modoPadrao: "light", modoVersion: 1 })
        const view = render(wrap(<ThemeSettingsCard options={{ defaultPrimary: "#7C3AED", assets, preview: () => null }} />))
        await waitFor(() => expect(screen.getByText("Modo padrão")).toBeTruthy())
        fireEvent.click(radio("Escuro"))
        fireEvent.click(screen.getAllByRole("button", { name: "Desfazer" }).at(-1)!)
        expect(radio("Claro").getAttribute("aria-checked")).toBe("true")
        view.unmount()

        const readOnly = setup({ ...baseSettings, modoPadrao: "light", modoVersion: 1 })
        render(readOnly.wrap(<ThemeSettingsCard readOnly options={{ defaultPrimary: "#7C3AED", assets, preview: () => null }} />))
        await waitFor(() => expect(screen.getByText("Modo padrão")).toBeTruthy())
        expect(radio("Escuro").disabled).toBe(true)
        expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull()
    })

    it("app sem modo padrão (DTO sem modoPadrao): o card não aparece", async () => {
        const { wrap } = setup(baseSettings)
        render(wrap(<ThemeSettingsCard options={{ defaultPrimary: "#7C3AED", assets, preview: () => null }} />))
        await waitFor(() => expect(screen.getByText("Logo")).toBeTruthy())
        expect(screen.queryByText("Modo padrão")).toBeNull()
        expect(screen.queryByRole("radio", { name: "Padrão do sistema" })).toBeNull()
    })
})

describe("ThemeModeDefaultSync", () => {
    const root = document.documentElement
    let listeners: Array<() => void>
    let systemDark: boolean
    const setSystem = (dark: boolean) => {
        systemDark = dark
        act(() => listeners.forEach((listener) => listener()))
    }

    beforeEach(() => {
        localStorage.clear()
        document.cookie = `${THEME_MODE_STORAGE_KEY}=; max-age=0; path=/`
        root.dataset.theme = "light"
        root.dataset.themeMode = "light"
        listeners = []
        systemDark = false
        window.matchMedia = vi.fn(() => ({
            get matches() {
                return systemDark
            },
            addEventListener: (_: string, listener: () => void) => listeners.push(listener),
            removeEventListener: (_: string, listener: () => void) => (listeners = listeners.filter((item) => item !== listener)),
        })) as unknown as typeof window.matchMedia
    })

    function ModeProbe() {
        return <span data-testid="modo">{useThemeMode().mode}</span>
    }

    it("sem escolha guardada: aplica o padrão e avisa o useThemeMode; trocar o padrão reaplica", () => {
        const view = render(
            <>
                <ThemeModeDefaultSync defaultMode="dark" />
                <ModeProbe />
            </>,
        )
        expect(root.dataset.theme).toBe("dark")
        expect(screen.getByTestId("modo").textContent).toBe("dark")
        view.rerender(
            <>
                <ThemeModeDefaultSync defaultMode="light" />
                <ModeProbe />
            </>,
        )
        expect(root.dataset.theme).toBe("light")
        expect(screen.getByTestId("modo").textContent).toBe("light")
    })

    it('"system": acompanha a troca do sistema até a pessoa escolher', () => {
        systemDark = true
        render(<ThemeModeDefaultSync defaultMode="system" />)
        expect(root.dataset.theme).toBe("dark")
        setSystem(false)
        expect(root.dataset.theme).toBe("light")
        localStorage.setItem(THEME_MODE_STORAGE_KEY, "light")
        setSystem(true)
        expect(root.dataset.theme).toBe("light")
    })

    it('escolha só no cookie (localStorage apagado): não aplica o padrão nem segue o sistema', () => {
        document.cookie = `${THEME_MODE_STORAGE_KEY}=light; path=/`
        systemDark = true
        render(<ThemeModeDefaultSync defaultMode="system" />)
        expect(root.dataset.theme).toBe("light")
        setSystem(true)
        expect(root.dataset.theme).toBe("light")
    })

    it("com escolha guardada: não mexe no modo", () => {
        localStorage.setItem(THEME_MODE_STORAGE_KEY, "light")
        render(<ThemeModeDefaultSync defaultMode="dark" />)
        expect(root.dataset.theme).toBe("light")
    })
})
