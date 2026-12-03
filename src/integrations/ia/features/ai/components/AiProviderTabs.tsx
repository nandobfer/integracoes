"use client"

import { OptionTabs, type OptionTabsOption } from "../../../../../react/ui/option-tabs"
import { getAiProvider, isCustomAiProviderId, type AiProviderId, type AiProviderStatusDto } from "../../../ai/providers"

/** Rótulo do provedor customizado salvo numa configuração depois de excluído (OPE-230, D4). */
export const REMOVED_AI_PROVIDER_LABEL = "Provedor removido"

export interface AiProviderExtraOption {
    value: string
    label: string
    tooltip?: string
    /** Antes (ex.: "Mesmo do agente") ou depois dos provedores (padrão: antes). */
    position?: "start" | "end"
}

interface AiProviderTabsProps {
    id: string
    providers: readonly AiProviderStatusDto[]
    /** Provedores oferecidos, na ordem exibida. */
    allowed: readonly AiProviderId[]
    value: string | null
    onChange: (next: string) => void
    /** Opções que não são provedores do Opex (ex.: "Local", "Desligado"), sempre habilitadas. */
    extraOptions?: readonly AiProviderExtraOption[]
    /** Mostrado no lugar das abas quando nenhum provedor permitido está conectado e não há opção extra. */
    emptyText?: string
    disabled?: boolean
}

/**
 * Seletor de provedor das features de IA: só os conectados podem ser escolhidos (os demais ficam
 * desabilitados com "X: não conectado"). Compartilhado por `/integracoes/ia`, Agente Opex, Agente
 * Mentor e a aba Provedores do Engramind. Um provedor customizado salvo que já foi excluído aparece como
 * "Provedor removido" (desabilitado e marcado), com o aviso para trocar (decisão D4 da OPE-230).
 */
export function AiProviderTabs({ id, providers, allowed, value, onChange, extraOptions = [], emptyText, disabled }: AiProviderTabsProps) {
    const anyConnected = allowed.some((providerId) => providers.find((item) => item.id === providerId)?.connected)
    // Sem a lista carregada não dá para dizer que foi excluído.
    const removed = Boolean(value && isCustomAiProviderId(value) && providers.length > 0 && !providers.some((item) => item.id === value))
    if (emptyText && !anyConnected && extraOptions.length === 0 && !removed) return <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">{emptyText}</p>
    const extra = (position: "start" | "end"): OptionTabsOption<string>[] =>
        extraOptions.filter((option) => (option.position ?? "start") === position).map((option) => ({ value: option.value, label: option.label, tooltip: option.tooltip }))
    const options: OptionTabsOption<string>[] = [
        ...extra("start"),
        ...allowed.map((providerId) => {
            const status = providers.find((item) => item.id === providerId)
            const connected = status?.connected === true
            // O nome cadastrado do customizado vem na situação: no navegador, `getAiProvider` só o conhece depois de a lista de
            // customizados ser lida (senão mostraria o slug).
            const name = status?.name || getAiProvider(providerId).name
            return { value: providerId, label: name, disabled: !connected, title: connected ? undefined : `${name}: não conectado` }
        }),
        ...extra("end"),
        ...(removed && value ? [{ value, label: REMOVED_AI_PROVIDER_LABEL, disabled: true, title: "O provedor customizado foi excluído: escolha outro provedor" }] : []),
    ]
    return (
        <>
            <OptionTabs<string> id={id} options={options} value={value ?? ""} onChange={onChange} disabled={disabled} className="w-full flex-wrap" />
            {removed && (
                <p role="alert" className="text-sm text-destructive" data-slot="removed-provider">
                    O provedor salvo foi excluído: escolha outro provedor. Até lá, este agente fica indisponível.
                </p>
            )}
        </>
    )
}
