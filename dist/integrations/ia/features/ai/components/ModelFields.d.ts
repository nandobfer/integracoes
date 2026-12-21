import type { AiModelDto, AiModelModality } from "../../../ai/providers";
/** Selo "Decisão" dos modelos de decisão (OPE-268). */
export declare function DecisionBadge(): import("react").JSX.Element;
/** Modalidade de um modelo do catálogo (ausente = texto). */
export declare const modelModalityOf: (model: Pick<AiModelDto, "modality">) => AiModelModality;
/** Chave única de um modelo na lista: o mesmo id pode ser texto e decisão (ex.: `gpt-6-luna`). */
export declare const modelOptionKey: (model: Pick<AiModelDto, "id" | "modality">) => string;
/** Linha de um modelo na busca: nome, id e os selos "Decisão" e "grátis". */
export declare function ModelOption({ model }: {
    model: AiModelDto;
}): import("react").JSX.Element;
interface ModelQuery {
    data?: AiModelDto[];
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    /** Uma modalidade falhou e a outra respondeu (`useAiModelsByModality`). */
    partialError?: {
        modality: AiModelModality;
        error: unknown;
    } | null;
    retryFailed?: () => unknown;
}
/** Aviso de falha parcial: os modelos de uma modalidade não vieram; a lista mostra os da outra (OPE-268). */
export declare function PartialModelsError({ partial, onRetry }: {
    partial: NonNullable<ModelQuery["partialError"]>;
    onRetry?: () => unknown;
}): import("react").JSX.Element;
interface ModelPickerFieldProps {
    id: string;
    /** Provedor dos modelos listados (escopo dos favoritos); `null` enquanto não há provedor escolhido. */
    provider: string | null;
    models: ModelQuery;
    modelId: string | null;
    /** Erro de validação do campo (o erro ao listar os modelos é mostrado sem ele). */
    error?: string;
    disabled?: boolean;
    placeholder?: string;
    /** Modalidade do modelo salvo, quando a lista junta texto e decisão (OPE-268); ausente = qualquer uma. */
    modality?: AiModelModality | null;
    onPick: (model: AiModelDto) => void;
}
/**
 * Campo "Modelo" das features de IA: busca nos modelos do provedor (fuse.js do `SearchPicker`), com o
 * modelo salvo mostrado mesmo fora da lista e os favoritos do provedor (estrela) no topo.
 * Compartilhado pelas abas de IA, pelo Agente Opex e pelo Agente Mentor.
 */
export declare function ModelPickerField({ id, provider, models, modelId, error, disabled, placeholder, modality, onPick }: ModelPickerFieldProps): import("react").JSX.Element;
/** Campo da variante/raciocínio do modelo: "Padrão do modelo" (`null`) ou uma das variantes. */
export declare function VariantSelectField({ id, label, variants, value, onChange }: {
    id: string;
    label: string;
    variants: readonly string[];
    value: string | null;
    onChange: (value: string | null) => void;
}): import("react").JSX.Element;
export {};
