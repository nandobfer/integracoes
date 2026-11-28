/**
 * @vitest-environment happy-dom
 */
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { framerMotionMock } from "../../helpers/framer-motion"
import { SecretValueInput, type SecretValueAction } from "../../../src/react/ui/secret-value-input"

vi.mock("framer-motion", () => framerMotionMock())
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function Harness({ onReveal, disabled, editBlockedReason }: { onReveal?: () => Promise<string>; disabled?: boolean; editBlockedReason?: string }) {
    const [action, setAction] = useState<SecretValueAction | undefined>()
    return <SecretValueInput id="secret-password" label="Senha" configured statusLabel="Configurado" action={action} onChange={setAction} onReveal={onReveal} disabled={disabled} editBlockedReason={editBlockedReason} />
}

describe("SecretValueInput", () => {
    it("clicar em qualquer ponto do campo abre a edição com o foco no campo vazio", () => {
        render(<Harness />)
        fireEvent.click(screen.getByText("Configurado"))
        const input = screen.getByPlaceholderText("Novo valor para senha") as HTMLInputElement
        expect(input.value).toBe("")
        expect(document.activeElement).toBe(input)
    })

    it("Enter no campo também abre a edição", () => {
        render(<Harness />)
        fireEvent.keyDown(screen.getByRole("button", { name: "Substituir senha" }), { key: "Enter" })
        expect(screen.getByPlaceholderText("Novo valor para senha")).toBeTruthy()
    })

    it("o olho revela e oculta o valor; entrar em edição não mostra o valor antigo", async () => {
        const onReveal = vi.fn(async () => "s3nh4")
        render(<Harness onReveal={onReveal} />)
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Visualizar" }))
        })
        expect(screen.getByText("s3nh4")).toBeTruthy()
        // Revelar não abre a edição.
        expect(screen.queryByPlaceholderText("Novo valor para senha")).toBeNull()
        fireEvent.click(screen.getByRole("button", { name: "Ocultar" }))
        expect(screen.queryByText("s3nh4")).toBeNull()
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Visualizar" }))
        })
        fireEvent.click(screen.getByText("Configurado"))
        expect((screen.getByPlaceholderText("Novo valor para senha") as HTMLInputElement).value).toBe("")
        expect(screen.queryByText("s3nh4")).toBeNull()
        expect(onReveal).toHaveBeenCalledTimes(2)
    })

    it("falha ao buscar mostra o aviso e mantém o campo mascarado", async () => {
        render(<Harness onReveal={async () => Promise.reject({ response: { data: { error: "Sem permissão" } } })} />)
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Visualizar" }))
        })
        expect(screen.getByRole("alert").textContent).toContain("Sem permissão")
        expect(screen.getByText("••••••••")).toBeTruthy()
    })

    it("sem `onReveal` (quem só vê) não há olho; desabilitado, o campo não abre a edição", () => {
        render(<Harness disabled />)
        expect(screen.queryByRole("button", { name: "Visualizar" })).toBeNull()
        fireEvent.click(screen.getByText("Configurado"))
        expect(screen.queryByPlaceholderText("Novo valor para senha")).toBeNull()
    })

    it("não há botão de editar à parte (lápis): só o campo inteiro abre a edição, com o cursor de clique", () => {
        render(<Harness onReveal={async () => "x"} />)
        const names = screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"))
        expect(names).toEqual(["Substituir senha", "Visualizar", "Limpar"])
        const box = screen.getByRole("button", { name: "Substituir senha" })
        expect(box.className).toContain("cursor-pointer")
        fireEvent.keyDown(box, { key: " " })
        expect(screen.getByPlaceholderText("Novo valor para senha")).toBeTruthy()
    })

    it("edição bloqueada: o próprio campo explica o motivo e não abre a edição", () => {
        render(<Harness editBlockedReason="Configure a chave de criptografia" />)
        const box = screen.getByRole("button", { name: "Substituir senha" })
        expect(box.getAttribute("aria-disabled")).toBe("true")
        expect(document.getElementById(box.getAttribute("aria-describedby")!)?.textContent).toBe("Configure a chave de criptografia")
        fireEvent.click(box)
        fireEvent.keyDown(box, { key: "Enter" })
        expect(screen.queryByPlaceholderText("Novo valor para senha")).toBeNull()
    })

    it("Limpar marca a remoção e Desfazer volta a manter o valor", () => {
        render(<Harness />)
        fireEvent.click(screen.getByRole("button", { name: "Limpar" }))
        expect(screen.getByText("Será removido ao salvar")).toBeTruthy()
        fireEvent.click(screen.getByRole("button", { name: "Desfazer" }))
        expect(screen.getByText("Configurado")).toBeTruthy()
    })
})
