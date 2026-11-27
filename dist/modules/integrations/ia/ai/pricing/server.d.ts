import { AiBilling } from '../provider-cost.js';
import { CommandCodePricing } from './command-code.js';
import { ModelsDevCatalog } from './models-dev.js';
import { TokenBreakdown, ListCost } from './types.js';

declare const PRICE_CATALOG_TIMEOUT_MS = 8000;
interface CatalogCopy<T> {
    data: T;
    at: string;
}
/** Somente testes: zera as cópias em memória. */
declare function resetPricingCacheForTests(): void;
/** Catálogo do models.dev (Anthropic, OpenAI, Gemini): memória por 6 h; falhou, a última cópia boa. */
declare function loadModelsDevCatalog(signal?: AbortSignal, options?: {
    fresh?: boolean;
}): Promise<CatalogCopy<ModelsDevCatalog> | null>;
/** Preços do Command Code pelo catálogo da geração (prazo e cópia em memória dele); sem ele, a cópia do banco. */
declare function loadCommandCodePricing(signal?: AbortSignal): Promise<CatalogCopy<Record<string, CommandCodePricing>> | null>;
interface StepPricer {
    /** Custo de tabela do passo que começou em `at`. */
    price(tokens: TokenBreakdown, at: Date, billing?: AiBilling | null): ListCost;
}
/**
 * Prepara o preço do modelo para um turno. Lança só quando `signal` foi cancelado; qualquer outra falha vira um
 * pricer sem preço (com o motivo) para não segurar o turno.
 */
declare function createStepPricer(input: {
    provider: string;
    model: string;
    signal?: AbortSignal;
}): Promise<StepPricer>;

export { PRICE_CATALOG_TIMEOUT_MS, type StepPricer, createStepPricer, loadCommandCodePricing, loadModelsDevCatalog, resetPricingCacheForTests };
