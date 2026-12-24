"use client"

import type { ReactNode } from "react"
import { Controller, useWatch, type FieldValues, type UseFormReturn } from "react-hook-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../../../react/ui/card"
import { Field } from "../../../../../../react/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../../../react/ui/select"
import { apiErrorMessage } from "../../../../../../react/runtime"
import { FORM_GRID_WIDE } from "../../../../../../react/ui/form-grid"
import { getAiProvider, type AiModelModality, type AiProviderId, type AiProviderStatusDto } from "../../../../ai/providers"
import { useAiAgents, useAiModelsByModality } from "../../hooks/useAi"
import { AiProviderTabs } from "../AiProviderTabs"
import { modelModalityOf, ModelPickerField, VariantSelectField } from "../ModelFields"
import { FallbackModelsField } from "../model-picker/FallbackModelsField"
import type { ModelChoice } from "../../model-fallbacks"

const DEFAULT_OPTION = "__default__"

/** Campos de provedor compartilhados pelas features de IA. */
export interface ProviderModelFields {
    /** Ausente quando a feature é exclusiva de um provedor (ex.: "Estimar prazos" → OpenCode). */
    provider?: AiProviderId | null
    model: string | null
    agent: string | null
    variant: string | null
}

interface ProviderModelCardProps<T extends FieldValues> {
    form: UseFormReturn<T>
    providers: AiProviderStatusDto[]
    /**
     * Troca de provedor. O card NÃO grava o campo sozinho: sem este handler, o clique no provedor não faz nada. Quem usa
     * grava o provedor e limpa o que depende dele (modelo, variante, agente e reservas).
     */
    onProviderChange?: (provider: AiProviderId) => void
    /** Feature exclusiva de um provedor: esconde o seletor e usa este provedor. */
    fixedProvider?: AiProviderId
    /** Caminho dos campos no formulário quando ficam aninhados (ex.: `opex.model` nos agentes rotineiros). */
    names?: ProviderModelNames
    /** Esconde o seletor de agente do OpenCode (o formulário não tem o campo). */
    hideAgent?: boolean
    /** Prefixo dos ids dos campos (vários cards na mesma tela). */
    idPrefix?: string
    /** Caminho da lista de modelos de fallback no formulário (só com o OpenCode; OPE-181). */
    fallbacksName?: string
    /**
     * Mostra a lista de fallback com qualquer provedor (padrão: só com o OpenCode), para quem tenta as reservas fora do
     * OpenCode. Os itens são modelos do provedor escolhido.
     */
    fallbacksForAnyProvider?: boolean
    /** `false`: os modelos de fallback não têm variante (quem executa usa o padrão de cada um). */
    fallbackVariants?: boolean
    fallbacksDescription?: string
    /** Descrição do card (padrão: só os provedores conectados podem ser escolhidos). */
    description?: ReactNode
    disabled?: boolean
    /** Campos extras da feature, no fim do card (ex.: temperatura). */
    children?: ReactNode
    /**
     * Modalidades oferecidas no campo Modelo (OPE-268): com `"decision"`, os modelos de decisão do provedor entram na
     * lista com o selo "Decisão" e a escolha grava a modalidade em `names.modality`. Ausente = só a lista de sempre.
     */
    modalities?: readonly AiModelModality[]
}

export interface ProviderModelNames {
    provider: string
    model: string
    agent: string
    variant: string
    /** Campo da modalidade (`"text"` | `"decision"`), usado com `modalities`. */
    modality?: string
}

const DEFAULT_NAMES: ProviderModelNames = { provider: "provider", model: "model", agent: "agent", variant: "variant" }

/** Mensagem de erro de um caminho com pontos (`opex.model`). */
function errorAt(errors: Record<string, unknown>, path: string): string | undefined {
    const value = path.split(".").reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined), errors)
    return value && typeof value === "object" && "message" in value ? String((value as { message?: unknown }).message ?? "") || undefined : undefined
}

/** Provedor (só os conectados), modelo, agente (OpenCode) e variante/raciocínio. */
export function ProviderModelCard<T extends FieldValues>({ form, providers, onProviderChange, fixedProvider, names = DEFAULT_NAMES, hideAgent = false, idPrefix = "ai", fallbacksName, fallbacksForAnyProvider = false, fallbackVariants = true, fallbacksDescription, description, disabled = false, children, modalities }: ProviderModelCardProps<T>) {
    const cardForm = form as unknown as UseFormReturn<Record<string, unknown>>
    const errors = cardForm.formState.errors as Record<string, unknown>
    const watchedProvider = useWatch({ control: cardForm.control, name: names.provider }) as AiProviderId | null | undefined
    const provider = fixedProvider ?? watchedProvider ?? null
    const modelId = useWatch({ control: cardForm.control, name: names.model }) as string | null
    const variantId = useWatch({ control: cardForm.control, name: names.variant }) as string | null
    const modalityName = modalities && names.modality ? names.modality : null
    const watchedModality = useWatch({ control: cardForm.control, name: modalityName ?? names.model, disabled: !modalityName }) as unknown
    const modality: AiModelModality | null = modalityName ? (watchedModality === "decision" ? "decision" : "text") : null
    const def = provider ? getAiProvider(provider) : null
    const models = useAiModelsByModality(provider, modalities)
    const agents = useAiAgents(def?.supportsAgent === true && !hideAgent)
    // Modalidade salva conhecida: só a entrada da mesma modalidade (o mesmo id na outra não empresta variantes).
    const model = models.data?.find((item) => item.id === modelId && (!modality || modelModalityOf(item) === modality))

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">Provedor e modelo</CardTitle>
                <CardDescription>{description ?? "Só os provedores conectados podem ser escolhidos. Configure e teste-os em Provedores de IA."}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
                {!fixedProvider && (
                    <Field id={`${idPrefix}-provider`} label="Provedor" error={errorAt(errors, names.provider)}>
                        <AiProviderTabs
                            id={`${idPrefix}-provider`}
                            providers={providers}
                            allowed={providers.map((item) => item.id)}
                            value={provider}
                            disabled={disabled}
                            onChange={(next) => onProviderChange?.(next as AiProviderId)}
                            emptyText="Nenhum provedor conectado: configure e teste um provedor em Provedores de IA."
                        />
                    </Field>
                )}

                <div className={FORM_GRID_WIDE}>
                    <ModelPickerField
                        id={`${idPrefix}-model`}
                        provider={provider}
                        models={models}
                        modelId={modelId}
                        error={errorAt(errors, names.model)}
                        disabled={disabled || !provider}
                        placeholder={provider ? "Escolha o modelo" : "Escolha o provedor primeiro"}
                        modality={modality}
                        onPick={(item) => {
                            cardForm.setValue(names.model, item.id, { shouldDirty: true, shouldValidate: true })
                            cardForm.setValue(names.variant, null, { shouldDirty: true })
                            if (modalityName) cardForm.setValue(modalityName, modelModalityOf(item), { shouldDirty: true, shouldValidate: true })
                        }}
                    />

                    {def && model && model.variants.length > 0 && (
                        <Controller
                            control={cardForm.control}
                            name={names.variant}
                            render={({ field }) => <VariantSelectField id={`${idPrefix}-variant`} label={def.variantLabel} variants={model.variants} value={(field.value as string | null) ?? null} onChange={field.onChange} />}
                        />
                    )}

                    {def?.supportsAgent && !hideAgent && (
                        <Field id={`${idPrefix}-agent`} label="Agente do OpenCode" error={agents.isError ? apiErrorMessage(agents.error, "Não foi possível listar os agentes") : undefined}>
                            <Controller
                                control={cardForm.control}
                                name={names.agent}
                                render={({ field }) => (
                                    <Select value={(field.value as string | null) ?? DEFAULT_OPTION} onValueChange={(value) => field.onChange(value === DEFAULT_OPTION ? null : value)}>
                                        <SelectTrigger id={`${idPrefix}-agent`} className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={DEFAULT_OPTION}>Padrão do servidor</SelectItem>
                                            {(agents.data ?? []).map((agent) => (
                                                <SelectItem key={agent.id} value={agent.id}>
                                                    {agent.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </Field>
                    )}
                </div>

                {fallbacksName && (provider === "opencode" || (fallbacksForAnyProvider && provider)) && (
                    <Controller
                        control={cardForm.control}
                        name={fallbacksName}
                        render={({ field }) => (
                            <FallbackModelsField
                                id={`${idPrefix}-fallbacks`}
                                value={(field.value as ModelChoice[] | undefined) ?? []}
                                onChange={(next) => cardForm.setValue(fallbacksName, next, { shouldDirty: true, shouldValidate: true })}
                                models={models}
                                primary={{ model: modelId || null, variant: variantId ?? null }}
                                description={fallbacksDescription}
                                variants={fallbackVariants}
                                disabled={disabled}
                            />
                        )}
                    />
                )}
                {children}
            </CardContent>
        </Card>
    )
}
