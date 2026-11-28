import type { AiBilling } from "../provider-cost";
import { type CommandCodePricing } from "./command-code";
import { type CatalogCopy } from "../../../models-dev/server";
import type { ListCost, TokenBreakdown } from "./types";
export { PRICE_CATALOG_TIMEOUT_MS, loadModelsDevCatalog } from "../../../models-dev/server";
/** Somente testes: zera as cópias em memória. */
export declare function resetPricingCacheForTests(): void;
/** Preços do Command Code pelo catálogo da geração (prazo e cópia em memória dele); sem ele, a cópia do banco. */
export declare function loadCommandCodePricing(signal?: AbortSignal): Promise<CatalogCopy<Record<string, CommandCodePricing>> | null>;
export interface StepPricer {
    /** Custo de tabela do passo que começou em `at`. */
    price(tokens: TokenBreakdown, at: Date, billing?: AiBilling | null): ListCost;
}
/**
 * Prepara o preço do modelo para um turno. Lança só quando `signal` foi cancelado; qualquer outra falha vira um
 * pricer sem preço (com o motivo) para não segurar o turno.
 */
export declare function createStepPricer(input: {
    provider: string;
    model: string;
    signal?: AbortSignal;
}): Promise<StepPricer>;
