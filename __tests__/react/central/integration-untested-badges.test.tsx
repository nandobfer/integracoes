/** @vitest-environment happy-dom */
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { INTEGRATION_UNTESTED_MESSAGE } from "../../../src/core/dto"
import { IntegrationStatusDot } from "../../../src/react/central/IntegrationBadges"
import { IntegrationRowActions } from "../../../src/react/central/IntegrationRowActions"

/**
 * Integração sem teste de conexão (MON-11): bolinha neutra e vazada, sem pulso, com o rótulo "Sem teste de conexão" —
 * diferente da falha (vermelha) e do "Ainda não verificado". "Testar conexão" fica desabilitado com o motivo.
 */

describe("IntegrationStatusDot", () => {
    it("sem teste: neutro, sem pulso e com a frase do estado", () => {
        render(<IntegrationStatusDot health={{ status: "untested", message: INTEGRATION_UNTESTED_MESSAGE }} />)
        const dot = screen.getByLabelText("Sem teste de conexão")
        expect(dot.dataset.status).toBe("untested")
        expect(dot.querySelectorAll("span")).toHaveLength(1)
        expect(dot.innerHTML).not.toContain("bg-red-500")
        expect(dot.innerHTML).toContain("bg-transparent")
    })

    it("falha continua vermelha e diferente do estado sem teste", () => {
        render(<IntegrationStatusDot health={{ status: "error", message: "Credenciais recusadas" }} />)
        const dot = screen.getByLabelText("Falha na conexão")
        expect(dot.dataset.status).toBe("error")
        expect(dot.innerHTML).toContain("bg-red-500")
    })
})

describe("IntegrationRowActions", () => {
    it("sem teste, \"Testar conexão\" fica desabilitado com o motivo; o debug continua", () => {
        const onTest = vi.fn()
        render(<IntegrationRowActions onTest={onTest} onDebug={vi.fn()} testable={false} />)
        const test = screen.getByRole("button", { name: "Testar conexão" }) as HTMLButtonElement
        expect(test.disabled).toBe(true)
        expect(test.title).toBe(INTEGRATION_UNTESTED_MESSAGE)
        expect((screen.getByRole("button", { name: "Debug" }) as HTMLButtonElement).disabled).toBe(false)
    })

    it("com teste, o botão continua ativo", () => {
        render(<IntegrationRowActions onTest={vi.fn()} onDebug={vi.fn()} />)
        expect((screen.getByRole("button", { name: "Testar conexão" }) as HTMLButtonElement).disabled).toBe(false)
    })
})
