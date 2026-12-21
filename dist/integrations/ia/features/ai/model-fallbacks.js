import { z } from "zod";
/**
 * Modelos de fallback (puro, sem servidor): a mesma lista e a mesma validação para todo turno do
 * OpenCode do app — papéis da mesa e do fork, Agente Adversário, Arquiteto, Revisor de PR, Refinador,
 * agentes rotineiros (motor OpenCode) e Maddox. A execução da corrente é o `runWithFallback`
 * (`features/agentic/server/model-fallback.ts`).
 */
/** Máximo de modelos de fallback por configuração. */
export const MAX_MODEL_FALLBACKS = 5;
/**
 * Um modelo (`provedor/modelo`) e a variante — item da lista de fallback. `modality: "decision"` marca um modelo de
 * decisão (OPE-268): o mesmo id pode ser texto e decisão (ex.: `openai/gpt-6-luna`); ausente = texto.
 */
export const modelChoiceSchema = z.object({
    model: z.string().trim().min(1, "Escolha o modelo").max(200),
    variant: z.string().trim().max(50).nullable(),
    modality: z.enum(["text", "decision"]).optional(),
});
/** Lista de fallback (ordem = ordem de tentativa). */
export const fallbackListSchema = z.array(modelChoiceSchema).max(MAX_MODEL_FALLBACKS, `Até ${MAX_MODEL_FALLBACKS} modelos de fallback`);
const modalityOf = (choice) => (choice.modality === "decision" ? "decision" : "text");
export const sameModelChoice = (a, b) => a.model === b.model && (a.variant ?? null) === (b.variant ?? null) && modalityOf(a) === modalityOf(b);
/** Problema de um item: igual ao modelo principal (`primary`) ou repetido antes na lista (`duplicate`). */
export function fallbackConflict(list, index, primary) {
    const item = list[index];
    if (!item)
        return null;
    if (primary.model && sameModelChoice(item, primary))
        return "primary";
    if (list.slice(0, index).some((other) => sameModelChoice(other, item)))
        return "duplicate";
    return null;
}
/** Lista gravada: variante vazia vira `null`; ausente (configuração antiga) vira lista vazia; só a decisão fica marcada. */
export function normalizeFallbacks(list) {
    return (list ?? []).map((item) => ({ model: item.model, variant: item.variant || null, ...(item.modality === "decision" ? { modality: "decision" } : {}) }));
}
/** Mensagens do schema (API e formulário). */
export const FALLBACK_CONFLICT_MESSAGES = { primary: "O fallback é igual ao modelo principal", duplicate: "Modelo de fallback repetido" };
/** Aponta no `ctx` do `superRefine` os itens repetidos ou iguais ao principal, no caminho `path`. */
export function addFallbackIssues(ctx, list, primary, path) {
    list?.forEach((_, index) => {
        const conflict = fallbackConflict(list, index, primary);
        if (conflict)
            ctx.addIssue({ code: "custom", path: [...path, index, "model"], message: FALLBACK_CONFLICT_MESSAGES[conflict] });
    });
}
