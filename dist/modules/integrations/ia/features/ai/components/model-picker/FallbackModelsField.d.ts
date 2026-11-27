import * as React from 'react';
import { b as AiModelDto } from '../../../../../../../providers-CEVJvx5c.js';
import { z } from 'zod';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';

/** Um modelo (`provedor/modelo`) e a variante — item da lista de fallback. */
declare const modelChoiceSchema: z.ZodObject<{
    model: z.ZodString;
    variant: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
type ModelChoice = z.infer<typeof modelChoiceSchema>;

interface FallbackModelsFieldProps {
    id: string;
    value: ModelChoice[];
    onChange: (next: ModelChoice[]) => void;
    models: {
        data?: AiModelDto[];
        isLoading: boolean;
    };
    /** Modelo principal do papel (o fallback igual a ele é apontado como erro). */
    primary: {
        model: string | null;
        variant: string | null;
    };
}
/** Problema de um item da lista (mesma regra do schema): igual ao principal ou repetido. */
declare function fallbackIssue(list: ModelChoice[], index: number, primary: {
    model: string | null;
    variant: string | null;
}): string | null;
/** Texto curto da lista ("GPT-5 (high) → DeepSeek V3"), para o resumo herdado. */
declare function describeFallbacks(list: ModelChoice[] | null | undefined, models?: AiModelDto[]): string;
/**
 * Lista ordenada de modelos de fallback do OpenCode (até 5): tentados em ordem quando o modelo
 * principal (ou o anterior da lista) falha no provedor. Ordem por arrastar (dnd-kit). Compartilhada
 * pelas mesas, agentes (Adversário, Arquiteto, Revisor, Refinador, Maddox) e rotineiros (OPE-181).
 */
declare function FallbackModelsField({ id, value, onChange, models, primary }: FallbackModelsFieldProps): React.JSX.Element;

export { FallbackModelsField, describeFallbacks, fallbackIssue };
