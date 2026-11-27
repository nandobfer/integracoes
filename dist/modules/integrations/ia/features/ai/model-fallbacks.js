import { z } from 'zod';

// src/integrations/ia/features/ai/model-fallbacks.ts
var MAX_MODEL_FALLBACKS = 5;
var modelChoiceSchema = z.object({
  model: z.string().trim().min(1, "Escolha o modelo").max(200),
  variant: z.string().trim().max(50).nullable()
});
var fallbackListSchema = z.array(modelChoiceSchema).max(MAX_MODEL_FALLBACKS, `At\xE9 ${MAX_MODEL_FALLBACKS} modelos de fallback`);
var sameModelChoice = (a, b) => a.model === b.model && (a.variant ?? null) === (b.variant ?? null);
function fallbackConflict(list, index, primary) {
  const item = list[index];
  if (!item) return null;
  if (primary.model && sameModelChoice(item, primary)) return "primary";
  if (list.slice(0, index).some((other) => sameModelChoice(other, item))) return "duplicate";
  return null;
}
function normalizeFallbacks(list) {
  return (list ?? []).map((item) => ({ model: item.model, variant: item.variant || null }));
}
var FALLBACK_CONFLICT_MESSAGES = { primary: "O fallback \xE9 igual ao modelo principal", duplicate: "Modelo de fallback repetido" };
function addFallbackIssues(ctx, list, primary, path) {
  list?.forEach((_, index) => {
    const conflict = fallbackConflict(list, index, primary);
    if (conflict) ctx.addIssue({ code: "custom", path: [...path, index, "model"], message: FALLBACK_CONFLICT_MESSAGES[conflict] });
  });
}

export { FALLBACK_CONFLICT_MESSAGES, MAX_MODEL_FALLBACKS, addFallbackIssues, fallbackConflict, fallbackListSchema, modelChoiceSchema, normalizeFallbacks, sameModelChoice };
