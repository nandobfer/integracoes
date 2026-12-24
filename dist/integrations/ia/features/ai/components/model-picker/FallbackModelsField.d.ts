import type { AiModelDto } from "../../../../ai/providers";
import { type ModelChoice } from "../../model-fallbacks";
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
    /** Texto de apoio (padrão: o do turno do OpenCode). */
    description?: string;
    /** `false`: os itens não têm variante (quem executa usa o padrão de cada modelo). */
    variants?: boolean;
    disabled?: boolean;
}
/** Problema de um item da lista (mesma regra do schema): igual ao principal ou repetido. */
export declare function fallbackIssue(list: ModelChoice[], index: number, primary: {
    model: string | null;
    variant: string | null;
}): string | null;
/** Texto curto da lista ("GPT-5 (high) → DeepSeek V3"), para o resumo herdado. */
export declare function describeFallbacks(list: ModelChoice[] | null | undefined, models?: AiModelDto[]): string;
/**
 * Lista ordenada de modelos de fallback (até 5): tentados em ordem quando o modelo
 * principal (ou o anterior da lista) falha no provedor. Ordem por arrastar (dnd-kit). Compartilhada
 * pelas mesas, agentes (Adversário, Arquiteto, Revisor, Refinador, Maddox) e rotineiros (OPE-181).
 */
export declare function FallbackModelsField({ id, value, onChange, models, primary: primaryChoice, description, variants, disabled }: FallbackModelsFieldProps): import("react").JSX.Element;
export {};
