/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { ListFilters, SEARCH_DEBOUNCE_MS } from "../../../src/react/list/ListFilters"
import { Search } from "../../../src/react/ui/search"

describe("Search (campo de busca)", () => {
    it("Esc e o botão limpam o texto; Enter busca", () => {
        const onSearch = vi.fn()
        render(<Search label="Buscar integrações" onSearch={onSearch} />)
        const input = screen.getByRole("searchbox", { name: "Buscar integrações" }) as HTMLInputElement
        fireEvent.change(input, { target: { value: "smtp" } })
        fireEvent.keyDown(input, { key: "Enter" })
        expect(onSearch).toHaveBeenLastCalledWith("smtp")
        fireEvent.keyDown(input, { key: "Escape" })
        expect(input.value).toBe("")
        fireEvent.change(input, { target: { value: "s3" } })
        fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }))
        expect(input.value).toBe("")
        expect(onSearch).toHaveBeenLastCalledWith("")
    })
})

describe("ListFilters (cartão de filtros)", () => {
    it("contador só com total maior que zero; a busca só sai depois da pausa", () => {
        vi.useFakeTimers()
        try {
            const onChange = vi.fn()
            const { rerender } = render(<ListFilters total={0} search={{ value: "", onChange, placeholder: "Buscar" }} onClear={vi.fn()} />)
            expect(screen.queryByText(/REGISTRO/)).toBeNull()
            rerender(<ListFilters total={1234} search={{ value: "", onChange, placeholder: "Buscar" }} onClear={vi.fn()} />)
            expect(screen.getByText("1.234 REGISTROS")).toBeTruthy()
            fireEvent.change(screen.getByRole("searchbox"), { target: { value: "pix" } })
            act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1))
            expect(onChange).not.toHaveBeenCalled()
            act(() => vi.advanceTimersByTime(1))
            expect(onChange).toHaveBeenCalledWith("pix")
        } finally {
            vi.useRealTimers()
        }
    })

    it("Limpar zera o texto local e chama onClear", () => {
        const onClear = vi.fn()
        render(<ListFilters search={{ value: "abc", onChange: vi.fn(), placeholder: "Buscar" }} onClear={onClear} />)
        fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }))
        expect(onClear).toHaveBeenCalled()
        expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("")
    })
})
