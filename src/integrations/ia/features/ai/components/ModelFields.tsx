"use client"

import { Button } from "../../../../../react/ui/button"
import { Field } from "../../../../../react/ui/field"
import { FieldTrigger } from "../../../../../react/ui/field-trigger"
import { SearchPicker } from "../../../../../react/ui/search-picker"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../../react/ui/select"
import { apiErrorMessage } from "../../../../../react/runtime"
import type { AiModelDto, AiModelModality } from "../../../ai/providers"
import { useModelFavoritePicker } from "./model-picker/useModelFavoritePicker"

const DEFAULT_OPTION = "__default__"

/** Selo "Decisão" dos modelos de decisão (OPE-268). */
export function DecisionBadge() {
    return <span className="shrink-0 rounded border border-primary/40 px-1.5 text-[10px] font-medium text-primary">Decisão</span>
}

/** Modalidade de um modelo do catálogo (ausente = texto). */
export const modelModalityOf = (model: Pick<AiModelDto, "modality">): AiModelModality => (model.modality === "decision" ? "decision" : "text")

/** Chave única de um modelo na lista: o mesmo id pode ser texto e decisão (ex.: `gpt-6-luna`). */
export const modelOptionKey = (model: Pick<AiModelDto, "id" | "modality">) => `${modelModalityOf(model)}:${model.id}`

/** Linha de um modelo na busca: nome, id e os selos "Decisão" e "grátis". */
export function ModelOption({ model }: { model: AiModelDto }) {
    return (
        <span className="flex min-w-0 flex-1 items-center gap-2">
            <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{model.name}</span>
                <span className="block truncate font-mono text-[11px] text-muted-foreground">{model.id}</span>
            </span>
            {model.modality === "decision" && <DecisionBadge />}
            {model.free && <span className="shrink-0 rounded bg-primary/15 px-1.5 text-[10px] font-medium text-primary">grátis</span>}
        </span>
    )
}

interface ModelQuery {
    data?: AiModelDto[]
    isLoading: boolean
    isError: boolean
    error: unknown
    /** Uma modalidade falhou e a outra respondeu (`useAiModelsByModality`). */
    partialError?: { modality: AiModelModality; error: unknown } | null
    retryFailed?: () => unknown
}

/** Aviso de falha parcial: os modelos de uma modalidade não vieram; a lista mostra os da outra (OPE-268). */
export function PartialModelsError({ partial, onRetry }: { partial: NonNullable<ModelQuery["partialError"]>; onRetry?: () => unknown }) {
    const what = partial.modality === "decision" ? "os modelos de decisão" : "os modelos de texto"
    return (
        <p role="alert" className="flex flex-wrap items-center gap-x-2 text-xs text-destructive">
            <span>Não foi possível listar {what}: {apiErrorMessage(partial.error, "tente de novo")}</span>
            {onRetry && (
                <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => void onRetry()}>
                    Tentar de novo
                </Button>
            )}
        </p>
    )
}

interface ModelPickerFieldProps {
    id: string
    /** Provedor dos modelos listados (escopo dos favoritos); `null` enquanto não há provedor escolhido. */
    provider: string | null
    models: ModelQuery
    modelId: string | null
    /** Erro de validação do campo (o erro ao listar os modelos é mostrado sem ele). */
    error?: string
    disabled?: boolean
    placeholder?: string
    /** Modalidade do modelo salvo, quando a lista junta texto e decisão (OPE-268); ausente = qualquer uma. */
    modality?: AiModelModality | null
    onPick: (model: AiModelDto) => void
}

/**
 * Campo "Modelo" das features de IA: busca nos modelos do provedor (fuse.js do `SearchPicker`), com o
 * modelo salvo mostrado mesmo fora da lista e os favoritos do provedor (estrela) no topo.
 * Compartilhado pelas abas de IA, pelo Agente Opex e pelo Agente Mentor.
 */
export function ModelPickerField({ id, provider, models, modelId, error, disabled, placeholder = "Escolha o modelo", modality, onPick }: ModelPickerFieldProps) {
    const favorites = useModelFavoritePicker(provider)
    // Modalidade salva conhecida: só a entrada da mesma modalidade; sem ela, o campo mostra o id salvo.
    const model = models.data?.find((item) => item.id === modelId && (!modality || modelModalityOf(item) === modality))
    return (
        <Field id={id} label="Modelo" error={error ?? (models.isError ? apiErrorMessage(models.error, "Não foi possível listar os modelos") : undefined)}>
            <SearchPicker<AiModelDto>
                trigger={<FieldTrigger id={id} placeholder={placeholder} invalid={Boolean(error)} value={model ? model.name : modelId || undefined} disabled={disabled} />}
                items={models.data ?? []}
                getKey={modelOptionKey}
                searchKeys={["name", "id", "group"]}
                renderItem={(item) => <ModelOption model={item} />}
                {...favorites}
                onPick={onPick}
                loading={models.isLoading}
                disabled={disabled}
                matchTriggerWidth
                placeholder="Buscar modelo"
                searchLabel="Buscar modelo"
                listLabel="Modelos"
                emptyText={models.isError ? "Não foi possível listar os modelos" : "Nenhum modelo disponível"}
                emptySearchText="Nenhum modelo encontrado"
            />
            {models.partialError && <PartialModelsError partial={models.partialError} onRetry={models.retryFailed} />}
        </Field>
    )
}

/** Campo da variante/raciocínio do modelo: "Padrão do modelo" (`null`) ou uma das variantes. */
export function VariantSelectField({ id, label, variants, value, onChange }: { id: string; label: string; variants: readonly string[]; value: string | null; onChange: (value: string | null) => void }) {
    return (
        <Field id={id} label={label}>
            <Select value={value ?? DEFAULT_OPTION} onValueChange={(next) => onChange(next === DEFAULT_OPTION ? null : next)}>
                <SelectTrigger id={id} className="w-full">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={DEFAULT_OPTION}>Padrão do modelo</SelectItem>
                    {variants.map((variant) => (
                        <SelectItem key={variant} value={variant}>
                            {variant}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    )
}
