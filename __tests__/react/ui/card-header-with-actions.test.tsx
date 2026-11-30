/**
 * @vitest-environment happy-dom
 */
import type { ReactNode } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { Button } from "../../../src/react/ui/button"
import { CardDescription, CardHeaderWithActions, CardTitle } from "../../../src/react/ui/card"

afterEach(cleanup)

const classes = (element: Element | null) => (element?.getAttribute("class") ?? "").split(/\s+/)
const slot = (container: HTMLElement, name: string) => container.querySelector(`[data-slot="${name}"]`)

function renderHeader(actions?: ReactNode) {
    return render(
        <CardHeaderWithActions actions={actions}>
            <CardTitle>Provedores</CardTitle>
            <CardDescription>Configure cada provedor na própria página.</CardDescription>
        </CardHeaderWithActions>,
    )
}

/** O happy-dom não calcula leiaute: o contrato de classes é o que decide o leiaute em cada largura (ZC-77). */
describe("CardHeaderWithActions (cabeçalho de card com ações, ZC-77)", () => {
    it("empilha por padrão e só fica em linha pela largura do próprio card (container query)", () => {
        const { container } = renderHeader(<Button>Adicionar provedor customizado</Button>)
        expect(classes(slot(container, "card-header-with-actions"))).toContain("@container")
        const layout = classes(slot(container, "card-header-layout"))
        expect(layout).toContain("flex-col")
        expect(layout).toEqual(expect.arrayContaining(["@md:flex-row", "@md:justify-between", "@md:items-start"]))
        expect(layout).not.toContain("flex-row")
        expect(layout).not.toContain("sm:flex-row")
    })

    it("o texto pode encolher e as ações ocupam a linha no modo empilhado, sem shrink-0 fora da container query", () => {
        const { container } = renderHeader(<Button>Adicionar provedor customizado</Button>)
        const text = slot(container, "card-header-text")
        expect(classes(text)).toContain("min-w-0")
        expect(text?.textContent).toContain("Provedores")
        const actions = classes(slot(container, "card-header-actions"))
        expect(actions).toEqual(expect.arrayContaining(["flex-wrap", "[&>*]:flex-1", "@md:shrink-0", "@md:[&>*]:flex-none"]))
        expect(actions).not.toContain("shrink-0")
        expect(screen.getByRole("button", { name: "Adicionar provedor customizado" })).toBeTruthy()
    })

    it("sem ações não renderiza o bloco de ações", () => {
        const { container } = renderHeader()
        expect(slot(container, "card-header-actions")).toBeNull()
        const { container: falsy } = renderHeader(false)
        expect(slot(falsy, "card-header-actions")).toBeNull()
    })
})
