import * as React from 'react';
import { b as AiModelDto } from '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';

/** Escolha atual: `model: null` = padrão do agente; `overridden` = trocada só aqui. */
interface ModelChoice {
    model: string | null;
    variant: string | null;
    overridden: boolean;
}
/** Troca pedida (`model: null` = voltar ao padrão). */
interface ModelChoiceInput {
    model: string | null;
    variant: string | null;
}
interface ModelOverridePickerProps {
    id: string;
    /** Contexto do seletor para leitores de tela e dica: "Modelo do Plano" na mesa, "Modelo" no fork. */
    label: string;
    choice: ModelChoice;
    disabled?: boolean;
    onChange: (input: ModelChoiceInput) => void;
    /** Catálogo já carregado (ex.: pela rota do portal); ausente = `useAiModels("opencode")`. */
    models?: {
        data?: AiModelDto[];
        isLoading: boolean;
    };
    className?: string;
}
/**
 * Troca do modelo (e da variante) no chat do Agente Maddox (a mesa e o fork usam o popover "Modelos por etapa"): busca de modelos do OpenCode, variante quando
 * o modelo tem variantes e "Voltar ao padrão". Vale a partir do próximo turno.
 */
declare function ModelOverridePicker({ id, label, choice, disabled, onChange, models: provided, className }: ModelOverridePickerProps): React.JSX.Element;

export { type ModelChoice, type ModelChoiceInput, ModelOverridePicker };
