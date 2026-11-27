import { CostStepInput, BillingLookup } from '../effective.js';
import '../schemas.js';
import 'zod';

/** Somente testes. */
declare function resetBillingContextForTests(): void;
/** Monta o contexto para os passos informados. */
declare function buildBillingLookup(steps: readonly CostStepInput[]): Promise<BillingLookup>;

export { buildBillingLookup, resetBillingContextForTests };
