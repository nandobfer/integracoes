import type { AiModelDto } from "../../../../ai/providers";
/** Escolha atual: `model: null` = padrão do agente; `overridden` = trocada só aqui. */
export interface ModelChoice {
    model: string | null;
    variant: string | null;
    overridden: boolean;
}
/** Troca pedida (`model: null` = voltar ao padrão). */
export interface ModelChoiceInput {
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
export declare function ModelOverridePicker({ id, label, choice, disabled, onChange, models: provided, className }: ModelOverridePickerProps): import("react").JSX.Element;
export {};
