/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { framerMotionMock } from "../helpers/framer-motion"
import { inviteTexts } from "../../src/integrations/auth"
import { AcceptInviteForm, type PasswordResetApi } from "../../src/integrations/auth/react"

vi.mock("framer-motion", () => framerMotionMock())

/** Tela pública do convite: confere o link, define a senha com o schema da rota e trata link inválido. */

const texts = inviteTexts({ inviteInvalidMessage: "Convite vencido." })
const TOKEN = "t".repeat(43)
const fail = (status: number, code?: string) => Object.assign(new Error("x"), { response: { status, data: { success: false, code } } })
let post: ReturnType<typeof vi.fn>
const api = () => ({ post }) as unknown as PasswordResetApi
const ok = (data: unknown) => ({ data: { success: true, data } })
const type = (label: string, value: string) => fireEvent.input(screen.getByLabelText(label), { target: { value } })

beforeEach(() => {
    post = vi.fn()
})

describe("AcceptInviteForm", () => {
    it("link válido: define a senha e leva à entrada", async () => {
        post.mockResolvedValueOnce(ok({ valid: true })).mockResolvedValueOnce(ok({ accepted: true }))
        render(<AcceptInviteForm token={TOKEN} texts={texts} api={api()} signInHref="/entrar" />)
        await waitFor(() => expect(screen.getByLabelText("Senha")).toBeTruthy())
        expect(post).toHaveBeenCalledWith("/integrations/auth/invite/verify", { token: TOKEN })
        type("Senha", "senha-forte-1")
        type("Confirme a senha", "senha-forte-1")
        fireEvent.click(screen.getByRole("button", { name: "Definir senha" }))
        await waitFor(() => expect(screen.getByTestId("accept-invite-done")).toBeTruthy())
        expect(post).toHaveBeenLastCalledWith("/integrations/auth/invite/accept", { token: TOKEN, senha: "senha-forte-1", confirmarSenha: "senha-forte-1" })
        expect(screen.getByText(texts.successMessage)).toBeTruthy()
        expect(screen.getByRole("link", { name: "Ir para a entrada" }).getAttribute("href")).toBe("/entrar")
    })

    it("sem token ou com link vencido mostra a mensagem configurada", async () => {
        const { unmount } = render(<AcceptInviteForm token={null} texts={texts} api={api()} />)
        expect(screen.getByText("Convite vencido.")).toBeTruthy()
        expect(post).not.toHaveBeenCalled()
        unmount()
        post.mockResolvedValueOnce(ok({ valid: false }))
        render(<AcceptInviteForm token={TOKEN} texts={texts} api={api()} />)
        await waitFor(() => expect(screen.getByTestId("accept-invite-invalid")).toBeTruthy())
    })

    it("senhas diferentes não chamam a rota; link usado no meio do caminho cai no inválido", async () => {
        post.mockResolvedValueOnce(ok({ valid: true }))
        render(<AcceptInviteForm token={TOKEN} texts={texts} api={api()} />)
        await waitFor(() => expect(screen.getByLabelText("Senha")).toBeTruthy())
        type("Senha", "senha-forte-1")
        type("Confirme a senha", "outra-senha-1")
        fireEvent.click(screen.getByRole("button", { name: "Definir senha" }))
        await waitFor(() => expect(screen.getByText("As senhas não conferem.")).toBeTruthy())
        expect(post).toHaveBeenCalledTimes(1)
        post.mockRejectedValueOnce(fail(400, "INVITE_TOKEN_INVALID"))
        type("Confirme a senha", "senha-forte-1")
        fireEvent.click(screen.getByRole("button", { name: "Definir senha" }))
        await waitFor(() => expect(screen.getByTestId("accept-invite-invalid")).toBeTruthy())
    })
})
