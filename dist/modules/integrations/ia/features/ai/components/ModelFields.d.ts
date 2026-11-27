import * as React from 'react';
import { b as AiModelDto } from '../../../../../../providers-CEVJvx5c.js';
import '../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../crons-C8xbExL1.js';
import '../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../fields-PhumHk9B.js';

/** Linha de um modelo na busca: nome, id e o selo "grátis". */
declare function ModelOption({ model }: {
    model: AiModelDto;
}): React.JSX.Element;
interface ModelQuery {
    data?: AiModelDto[];
    isLoading: boolean;
    isError: boolean;
    error: unknown;
}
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
    onPick: (model: AiModelDto) => void;
}
/**
 * Campo "Modelo" das features de IA: busca nos modelos do provedor (fuse.js do `SearchPicker`), com o
 * modelo salvo mostrado mesmo fora da lista e os favoritos do provedor (estrela) no topo.
 * Compartilhado pelas abas de IA, pelo Agente Opex e pelo Agente Mentor.
 */
declare function ModelPickerField({ id, provider, models, modelId, error, disabled, placeholder, onPick }: ModelPickerFieldProps): React.JSX.Element;
/** Campo da variante/raciocínio do modelo: "Padrão do modelo" (`null`) ou uma das variantes. */
declare function VariantSelectField({ id, label, variants, value, onChange }: {
    id: string;
    label: string;
    variants: readonly string[];
    value: string | null;
    onChange: (value: string | null) => void;
}): React.JSX.Element;

export { ModelOption, ModelPickerField, VariantSelectField };
