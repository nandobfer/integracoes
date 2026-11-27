import { z } from 'zod';

/**
 * Modelos de fallback (puro, sem servidor): a mesma lista e a mesma validação para todo turno do
 * OpenCode do app — papéis da mesa e do fork, Agente Adversário, Arquiteto, Revisor de PR, Refinador,
 * agentes rotineiros (motor OpenCode) e Maddox. A execução da corrente é o `runWithFallback`
 * (`features/agentic/server/model-fallback.ts`).
 */
/** Máximo de modelos de fallback por configuração. */
declare const MAX_MODEL_FALLBACKS = 5;
/** Um modelo (`provedor/modelo`) e a variante — item da lista de fallback. */
declare const modelChoiceSchema: z.ZodObject<{
    model: z.ZodString;
    variant: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
type ModelChoice = z.infer<typeof modelChoiceSchema>;
/** Lista de fallback (ordem = ordem de tentativa). */
declare const fallbackListSchema: z.ZodArray<z.ZodObject<{
    model: z.ZodString;
    variant: z.ZodNullable<z.ZodString>;
}, z.core.$strip>>;
type Choice = {
    model: string | null;
    variant: string | null;
};
declare const sameModelChoice: (a: Choice, b: Choice) => boolean;
/** Problema de um item: igual ao modelo principal (`primary`) ou repetido antes na lista (`duplicate`). */
declare function fallbackConflict(list: readonly ModelChoice[], index: number, primary: Choice): "primary" | "duplicate" | null;
/** Lista gravada: variante vazia vira `null`; ausente (configuração antiga) vira lista vazia. */
declare function normalizeFallbacks(list: readonly ModelChoice[] | null | undefined): ModelChoice[];
/** Mensagens do schema (API e formulário). */
declare const FALLBACK_CONFLICT_MESSAGES: {
    readonly primary: "O fallback é igual ao modelo principal";
    readonly duplicate: "Modelo de fallback repetido";
};
/** Aponta no `ctx` do `superRefine` os itens repetidos ou iguais ao principal, no caminho `path`. */
declare function addFallbackIssues(ctx: z.RefinementCtx, list: readonly ModelChoice[] | null | undefined, primary: Choice, path: (string | number)[]): void;

export { FALLBACK_CONFLICT_MESSAGES, MAX_MODEL_FALLBACKS, type ModelChoice, addFallbackIssues, fallbackConflict, fallbackListSchema, modelChoiceSchema, normalizeFallbacks, sameModelChoice };
