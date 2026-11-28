import type { BillingCycle, CancelCause, NormalizedEvent } from "../types";
export declare function cycleOf(frequency: unknown): BillingCycle | null;
/** `cancelledDueTo` → causa normalizada (o momento em que vale sai de `cancelPolicy`, em `cancelaNoFimDoCiclo`). */
export declare function cancelCauseOf(dueTo: unknown): CancelCause;
export declare function normalizeAbacateEvent(json: unknown): NormalizedEvent | null;
