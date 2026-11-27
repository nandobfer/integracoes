import { type UseFormReturn } from "react-hook-form";
import { type AiProviderId } from "../../../../ai/providers";
/** Campos comuns de prompt de uma feature de IA (amostragem do provedor e instruções). */
export interface PromptSamplingFields {
    provider: AiProviderId | null;
    temperature: number | null;
    maxOutputTokens: number | null;
    instructions: string;
}
/**
 * Temperatura e máximo de tokens (só nos provedores com amostragem) e as instruções com "Restaurar
 * padrão" — compartilhado pelas features (Resumos de tarefas, Descritivo de versão de plugin).
 */
export declare function PromptSamplingFieldsBlock({ form, idPrefix, defaultInstructions }: {
    form: UseFormReturn<PromptSamplingFields>;
    idPrefix: string;
    defaultInstructions: string;
}): import("react").JSX.Element;
