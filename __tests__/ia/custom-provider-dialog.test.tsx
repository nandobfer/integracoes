/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createIntegrationRegistry } from "../../src/core/registry"
import { IntegrationsProvider } from "../../src/react/provider"
import type { IntegrationsHttpClient } from "../../src/react/runtime"
import { CustomProviderDialog } from "../../src/integrations/ia/features/ai/components/custom/CustomProviderDialog"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function setup() {
    const post = vi.fn(async (_url: string, body?: unknown) => ({ data: { success: true, data: { slug: "groq", name: (body as { name: string }).name } } }))
    const api = { get: vi.fn(), post, patch: vi.fn(), put: vi.fn(), delete: vi.fn() } as unknown as IntegrationsHttpClient
    const onOpenChange = vi.fn()
    render(
        <QueryClientProvider client={new QueryClient()}>
            <IntegrationsProvider registry={createIntegrationRegistry({ integrations: [] })} api={api}>
                <CustomProviderDialog target={null} open onOpenChange={onOpenChange} />
            </IntegrationsProvider>
        </QueryClientProvider>,
    )
    return { post, onOpenChange }
}

describe("CustomProviderDialog", () => {
    it("cria o provedor com nome, URL e um modelo manual com preço", async () => {
        const { post, onOpenChange } = setup()
        fireEvent.change(screen.getByLabelText("Nome *"), { target: { value: "Groq" } })
        fireEvent.change(screen.getByLabelText("URL base *"), { target: { value: "https://api.groq.com/openai/v1/" } })
        fireEvent.click(screen.getByRole("button", { name: /Adicionar modelo/ }))
        fireEvent.change(await screen.findByLabelText("Id do modelo *"), { target: { value: "llama-3.1-70b" } })
        fireEvent.change(screen.getByLabelText("Entrada (US$)"), { target: { value: "0.59" } })
        const submit = screen.getByRole("button", { name: "Adicionar" })
        await waitFor(() => expect(submit.hasAttribute("disabled")).toBe(false))
        fireEvent.click(submit)
        await waitFor(() => expect(post).toHaveBeenCalledTimes(1))
        expect(post.mock.calls[0]![0]).toBe("/ai/custom-providers")
        expect(post.mock.calls[0]![1]).toEqual({
            name: "Groq",
            baseUrl: "https://api.groq.com/openai/v1",
            manualModels: [{ id: "llama-3.1-70b", inputUsdPerM: 0.59, outputUsdPerM: undefined }],
            endUserId: { enabled: false, field: "safety_identifier" },
            extraBody: null,
        })
        await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    })

    it("corpo da requisição: liga o identificador (mostra o nome do campo) e envia os parâmetros extras como objeto", async () => {
        const { post } = setup()
        fireEvent.change(screen.getByLabelText("Nome *"), { target: { value: "Kado" } })
        fireEvent.change(screen.getByLabelText("URL base *"), { target: { value: "https://api.kado.so/v1" } })
        expect(screen.queryByLabelText("Nome do campo *")).toBeNull()
        fireEvent.click(screen.getByLabelText("Enviar identificador do usuário final"))
        expect(((await screen.findByLabelText("Nome do campo *")) as HTMLInputElement).value).toBe("safety_identifier")
        fireEvent.change(screen.getByLabelText("Parâmetros extras (JSON)"), { target: { value: '{ "metadata": { "app": "opex" } }' } })
        const submit = screen.getByRole("button", { name: "Adicionar" })
        await waitFor(() => expect(submit.hasAttribute("disabled")).toBe(false))
        fireEvent.click(submit)
        await waitFor(() => expect(post).toHaveBeenCalledTimes(1))
        expect(post.mock.calls[0]![1]).toMatchObject({ endUserId: { enabled: true, field: "safety_identifier" }, extraBody: { metadata: { app: "opex" } } })
    })

    it("JSON inválido nos parâmetros extras mostra o erro e desliga o envio", async () => {
        const { post } = setup()
        fireEvent.change(screen.getByLabelText("Nome *"), { target: { value: "Kado" } })
        fireEvent.change(screen.getByLabelText("URL base *"), { target: { value: "https://api.kado.so/v1" } })
        fireEvent.change(screen.getByLabelText("Parâmetros extras (JSON)"), { target: { value: "{ metadata: " } })
        expect(await screen.findByText(/JSON inválido/)).toBeTruthy()
        expect(screen.getByRole("button", { name: "Adicionar" }).hasAttribute("disabled")).toBe(true)
        expect(post).not.toHaveBeenCalled()
    })

    it("URL inválida mantém o envio desligado e mostra o erro", async () => {
        const { post } = setup()
        fireEvent.change(screen.getByLabelText("Nome *"), { target: { value: "Groq" } })
        fireEvent.change(screen.getByLabelText("URL base *"), { target: { value: "api.groq.com" } })
        expect(await screen.findByText(/Informe uma URL http\(s\) válida/)).toBeTruthy()
        expect(screen.getByRole("button", { name: "Adicionar" }).hasAttribute("disabled")).toBe(true)
        expect(post).not.toHaveBeenCalled()
    })
})
