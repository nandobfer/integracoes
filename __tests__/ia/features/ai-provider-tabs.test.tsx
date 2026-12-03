/**
 * @vitest-environment happy-dom
 */
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render } from "@testing-library/react"
import { setKnownCustomAiProviders, type AiProviderStatusDto } from "../../../src/integrations/ia/ai/providers"
import { AiProviderTabs } from "../../../src/integrations/ia/features/ai/components/AiProviderTabs"

afterEach(() => {
    cleanup()
    setKnownCustomAiProviders([])
})

const statuses: AiProviderStatusDto[] = [
    { id: "anthropic", integrationId: "ai_anthropic", name: "Anthropic", configured: true, connected: true },
    { id: "custom-groq", integrationId: "ai_custom_groq", name: "Groq Cloud", configured: true, connected: true },
    { id: "custom-lento", integrationId: "ai_custom_lento", name: "Lento", configured: true, connected: false },
]

const tabs = (container: HTMLElement) =>
    [...container.querySelectorAll<HTMLButtonElement>('[role="radio"]')].map((button) => ({ label: button.textContent?.trim(), disabled: button.disabled, title: button.getAttribute("title") }))

describe("AiProviderTabs", () => {
    it("regressão (OPE-250): o provedor customizado aparece com o nome da situação, não com o slug", () => {
        const { container } = render(<AiProviderTabs id="p" providers={statuses} allowed={["anthropic", "custom-groq", "custom-lento"]} value={null} onChange={() => undefined} />)
        expect(tabs(container)).toEqual([
            { label: "Anthropic", disabled: false, title: null },
            { label: "Groq Cloud", disabled: false, title: null },
            { label: "Lento", disabled: true, title: "Lento: não conectado" },
        ])
    })

    it("sem a situação do provedor, usa o nome do catálogo (fixo ou customizado conhecido)", () => {
        setKnownCustomAiProviders([{ slug: "groq", name: "Groq conhecido" }])
        const { container } = render(<AiProviderTabs id="p" providers={[]} allowed={["gemini", "custom-groq"]} value={null} onChange={() => undefined} />)
        expect(tabs(container).map((tab) => tab.label)).toEqual(["Gemini", "Groq conhecido"])
    })
})
