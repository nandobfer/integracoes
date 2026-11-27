/**
 * Custo informado pelo provedor (módulo PURO). O OpenCode (sessão) põe o custo nos metadados do passo;
 * o OpenCode Go devolve no `usage` da resposta `cost` (cobrado em dinheiro, Extra Usage) e
 * `opencode: { billing_source, allowance, list_cost }` (allowance = dólares descontados da cota do Go).
 * Custo efetivo do Go = `cost + allowance` (decisão do dono na OPE-154).
 */
interface AiBilling {
    /** Origem da cobrança informada pelo Go (`go` = cota da assinatura). */
    source: string | null;
    /** Dólares descontados da cota da assinatura. */
    allowanceUsd: number | null;
    /** Preço de tabela do uso, independente de onde foi cobrado. */
    listCostUsd: number | null;
}
interface AiStepCost {
    costUsd: number | null;
    billing: AiBilling | null;
}
/** Procura o bloco `{ cost, opencode: { billing_source, … } }` em qualquer formato de resposta do Go. */
declare function findOpencodeGoCost(value: unknown, depth?: number): AiStepCost | null;
/** Soma de custos (passos ou respostas): `null` só quando nenhum lado informou. */
declare function addStepCost(a: AiStepCost | null, b: AiStepCost | null): AiStepCost | null;
/** Custo do passo informado pelo OpenCode de sessão (`providerMetadata.opencode.cost`). */
declare function opencodeSessionStepCost(providerMetadata: unknown): AiStepCost | null;
/**
 * Leitor incremental do corpo da resposta (SSE ou JSON): acumula o custo de cada resposta do Go sem
 * alterar os bytes repassados à SDK. Linhas partidas entre pedaços ficam no buffer.
 */
declare function createOpencodeGoCostScanner(onCost: (cost: AiStepCost) => void): {
    push(text: string): void;
    end(): void;
};

export { type AiBilling, type AiStepCost, addStepCost, createOpencodeGoCostScanner, findOpencodeGoCost, opencodeSessionStepCost };
