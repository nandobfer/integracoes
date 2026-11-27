import { type BillingLookup, type CostStepInput } from "../effective";
/** Somente testes. */
export declare function resetBillingContextForTests(): void;
/** Monta o contexto para os passos informados. */
export declare function buildBillingLookup(steps: readonly CostStepInput[]): Promise<BillingLookup>;
