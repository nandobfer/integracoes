import * as React from 'react';
import { UseFormReturn } from 'react-hook-form';
import { A as AiProviderId } from '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';

/** Campos comuns de prompt de uma feature de IA (amostragem do provedor e instruções). */
interface PromptSamplingFields {
    provider: AiProviderId | null;
    temperature: number | null;
    maxOutputTokens: number | null;
    instructions: string;
}
/**
 * Temperatura e máximo de tokens (só nos provedores com amostragem) e as instruções com "Restaurar
 * padrão" — compartilhado pelas features (Resumos de tarefas, Descritivo de versão de plugin).
 */
declare function PromptSamplingFieldsBlock({ form, idPrefix, defaultInstructions }: {
    form: UseFormReturn<PromptSamplingFields>;
    idPrefix: string;
    defaultInstructions: string;
}): React.JSX.Element;

export { type PromptSamplingFields, PromptSamplingFieldsBlock };
