import type { AiBilling } from "../provider-cost";
import { type CommandCodePricing } from "./command-code";
import { type ModelsDevCatalog } from "./models-dev";
import type { ListCost, TokenBreakdown } from "./types";
export declare const PRICE_CATALOG_TIMEOUT_MS = 8000;
interface CatalogCopy<T> {
    data: T;
    at: string;
}
/** Somente testes: zera as cópias em memória. */
export declare function resetPricingCacheForTests(): void;
/** Catálogo do models.dev (Anthropic, OpenAI, Gemini): memória por 6 h; falhou, a última cópia boa. */
export declare function loadModelsDevCatalog(signal?: AbortSignal, options?: {
    fresh?: boolean;
}): Promise<CatalogCopy<ModelsDevCatalog> | null>;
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
export {};
