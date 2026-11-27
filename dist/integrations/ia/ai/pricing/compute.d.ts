import type { ListCost, ModelPrice, PriceTier, TokenBreakdown } from "./types";
export declare const roundUsd: (value: number) => number;
/** Entrada total do passo: a informada ou a soma das partes. */
export declare function totalInputOf(tokens: TokenBreakdown): number | null;
/** Faixa do contexto: a primeira cujo teto comporta a entrada (sem teto = última). */
export declare function tierFor(tiers: readonly PriceTier[], contextTokens: number): {
    tier: PriceTier;
    index: number;
} | null;
export declare function missingCost(reason: string, source?: ListCost["source"]): ListCost;
/** Custo de tabela de um passo pelo preço do modelo. */
export declare function listCostOf(tokens: TokenBreakdown, price: ModelPrice): ListCost;
/** Custo de tabela informado pela própria resposta (OpenCode Go: `list_cost`). */
export declare function reportedListCost(listCostUsd: number | null | undefined, source: ListCost["source"]): ListCost;
