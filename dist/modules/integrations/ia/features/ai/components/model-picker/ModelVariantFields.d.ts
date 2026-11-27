import * as React from 'react';
import { b as AiModelDto } from '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';

interface ModelVariantValue {
    model: string | null;
    variant: string | null;
}
interface ModelVariantFieldsProps {
    id: string;
    value: ModelVariantValue;
    onChange: (next: ModelVariantValue) => void;
    models: {
        data?: AiModelDto[];
        isError?: boolean;
        isLoading: boolean;
        error?: unknown;
    };
    /** Rodapé da busca para limpar o modelo (ex.: "Usar o modelo padrão do agente"); ausente = sem rodapé. */
    clearLabel?: string;
    placeholder?: string;
    disabled?: boolean;
}
/**
 * Campos **Modelo** (busca de modelos do OpenCode) e **Variante (raciocínio)**, esta só quando o
 * modelo tem variantes. Compartilhados pelas etapas da configuração (padrão e central) e pela
 * configuração de modelos da mesa e do fork. Fragmento: os campos entram na grade do pai.
 * Trocar o modelo zera a variante.
 */
declare function ModelVariantFields({ id, value, onChange, models, clearLabel, placeholder, disabled }: ModelVariantFieldsProps): React.JSX.Element;

export { ModelVariantFields, type ModelVariantValue };
