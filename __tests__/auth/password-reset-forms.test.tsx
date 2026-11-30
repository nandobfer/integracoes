/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { framerMotionMock } from "../helpers/framer-motion"
import { passwordResetTexts } from "../../src/integrations/auth"
import { ForgotPasswordForm, ResetPasswordForm, type PasswordResetApi, type PasswordResetSlots } from "../../src/integrations/auth/react"

vi.mock("framer-motion", () => framerMotionMock())

/** Formulários públicos do "Esqueci minha senha": estados, validação com o schema da rota e as peças do app. */

const texts = passwordResetTexts({})
const TOKEN = "t".repeat(43)
const fail = (status: number, code?: string) => Object.assign(new Error("x"), { response: { status, data: { success: false, code } } })
let post: ReturnType<typeof vi.fn>
const api = () => ({ post }) as unknown as PasswordResetApi
const ok = (data: unknown) => ({ data: { success: true, data } })

beforeEach(() => {
    post = vi.fn()
})

const type = (label: string, value: string) => fireEvent.input(screen.getByLabelText(label), { target: { value } })

describe("ForgotPasswordForm", () => {
    it("pede o link e mostra a mesma mensagem, com o caminho de volta", async () => {
        post.mockResolvedValue(ok({ requested: true }))
        render(<ForgotPasswordForm texts={texts} api={api()} signInHref="/entrar" />)
        expect(screen.getByText(texts.requestTitle)).toBeTruthy()
        type("E-mail", "ana@exemplo.com")
        fireEvent.click(screen.getByRole("button", { name: "Enviar link" }))
        await waitFor(() => expect(screen.getByTestId("forgot-password-sent")).toBeTruthy())
        expect(post).toHaveBeenCalledWith("/integrations/auth/password-reset/request", { email: "ana@exemplo.com" })
        expect(screen.getByText(texts.sentMessage)).toBeTruthy()
        expect(screen.getByRole("link", { name: "Voltar para a entrada" }).getAttribute("href")).toBe("/entrar")
    })

    it("e-mail inválido não chama a rota; erro do servidor mostra a mensagem e deixa tentar de novo", async () => {
        render(<ForgotPasswordForm texts={texts} api={api()} />)
        type("E-mail", "nao-e-email")
        fireEvent.click(screen.getByRole("button", { name: "Enviar link" }))
        await waitFor(() => expect(screen.getByText("E-mail inválido")).toBeTruthy())
        expect(post).not.toHaveBeenCalled()
        post.mockRejectedValueOnce(fail(500)).mockResolvedValueOnce(ok({ requested: true }))
        type("E-mail", "ana@exemplo.com")
        fireEvent.click(screen.getByRole("button", { name: "Enviar link" }))
        await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Não foi possível enviar o pedido. Tente novamente."))
        fireEvent.click(screen.getByRole("button", { name: "Enviar link" }))
        await waitFor(() => expect(screen.getByTestId("forgot-password-sent")).toBeTruthy())
    })

    it("usa as peças do app no lugar das padrão", () => {
        const slots: Partial<PasswordResetSlots> = {
            Frame: ({ children }: { children: ReactNode }) => <section data-testid="app-frame">{children}</section>,
            SubmitButton: ({ children }: { children: ReactNode }) => <button type="submit" data-testid="app-button">{children}</button>,
        }
        render(<ForgotPasswordForm texts={texts} api={api()} slots={slots} />)
        expect(screen.getByTestId("app-frame")).toBeTruthy()
        expect(screen.getByTestId("app-button").textContent).toBe("Enviar link")
    })
})

describe("ResetPasswordForm", () => {
    it("sem token: link inválido com \"Pedir um novo link\", sem chamar a rota", () => {
        render(<ResetPasswordForm token={null} texts={texts} api={api()} forgotHref="/esqueci" />)
        expect(screen.getByTestId("reset-password-invalid").textContent).toContain(texts.invalidMessage)
        expect(screen.getByRole("link", { name: "Pedir um novo link" }).getAttribute("href")).toBe("/esqueci")
        expect(post).not.toHaveBeenCalled()
    })

    it("link expirado: estado inválido", async () => {
        post.mockResolvedValue(ok({ valid: false }))
        render(<ResetPasswordForm token={TOKEN} texts={texts} api={api()} />)
        await waitFor(() => expect(screen.getByTestId("reset-password-invalid")).toBeTruthy())
        expect(post).toHaveBeenCalledWith("/integrations/auth/password-reset/verify", { token: TOKEN })
    })

    it("senhas diferentes: erro no campo de confirmação; iguais: redefine e leva à entrada", async () => {
        post.mockResolvedValueOnce(ok({ valid: true })).mockResolvedValueOnce(ok({ reset: true }))
        render(<ResetPasswordForm token={TOKEN} texts={texts} api={api()} passwordMinLength={8} />)
        await waitFor(() => expect(screen.getByLabelText("Nova senha")).toBeTruthy())
        type("Nova senha", "nova-senha-1")
        type("Confirme a nova senha", "outra-senha")
        fireEvent.click(screen.getByRole("button", { name: "Redefinir senha" }))
        await waitFor(() => expect(screen.getByText("As senhas não conferem.")).toBeTruthy())
        expect(post).toHaveBeenCalledTimes(1)
        type("Confirme a nova senha", "nova-senha-1")
        fireEvent.click(screen.getByRole("button", { name: "Redefinir senha" }))
        await waitFor(() => expect(screen.getByTestId("reset-password-done")).toBeTruthy())
        expect(post).toHaveBeenLastCalledWith("/integrations/auth/password-reset/confirm", { token: TOKEN, senha: "nova-senha-1", confirmarSenha: "nova-senha-1" })
        expect(screen.getByText(texts.successMessage)).toBeTruthy()
        expect(screen.getByRole("link", { name: "Ir para a entrada" }).getAttribute("href")).toBe("/sign-in")
    })

    it("link usado no meio do caminho (400 RESET_TOKEN_INVALID): cai no estado inválido", async () => {
        post.mockResolvedValueOnce(ok({ valid: true })).mockRejectedValueOnce(fail(400, "RESET_TOKEN_INVALID"))
        render(<ResetPasswordForm token={TOKEN} texts={texts} api={api()} />)
        await waitFor(() => expect(screen.getByLabelText("Nova senha")).toBeTruthy())
        type("Nova senha", "nova-senha-1")
        type("Confirme a nova senha", "nova-senha-1")
        fireEvent.click(screen.getByRole("button", { name: "Redefinir senha" }))
        await waitFor(() => expect(screen.getByTestId("reset-password-invalid")).toBeTruthy())
    })

    it("falha ao conferir o link: tentar novamente confere de novo", async () => {
        post.mockRejectedValueOnce(fail(500)).mockResolvedValueOnce(ok({ valid: true }))
        render(<ResetPasswordForm token={TOKEN} texts={texts} api={api()} />)
        await waitFor(() => expect(screen.getByText("Não foi possível conferir o link. Tente novamente.")).toBeTruthy())
        fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }))
        await waitFor(() => expect(screen.getByLabelText("Nova senha")).toBeTruthy())
        expect(post).toHaveBeenCalledTimes(2)
    })

    it("cliente HTTP novo a cada render não confere o link de novo", async () => {
        post.mockResolvedValue(ok({ valid: true }))
        const { rerender } = render(<ResetPasswordForm token={TOKEN} texts={texts} api={api()} />)
        await waitFor(() => expect(screen.getByLabelText("Nova senha")).toBeTruthy())
        rerender(<ResetPasswordForm token={TOKEN} texts={texts} api={api()} />)
        rerender(<ResetPasswordForm token={TOKEN} texts={texts} api={api()} />)
        expect(post).toHaveBeenCalledTimes(1)
    })
})
