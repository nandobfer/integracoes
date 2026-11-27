/**
 * Formatação numérica pt-BR — cópia de `src/lib/format.ts` do Smart Desk (mesmas funções usadas
 * nos campos monetários do formulário de proposta, `MarketProposalDialog`).
 */
/**
 * Formata número no padrão brasileiro (#.###,##)
 *
 * @param value - Valor numérico
 * @param decimals - Casas decimais (padrão: 2)
 * @returns String formatada (ex: 1.234,56)
 */
declare function formatNumberBR(value: number, decimals?: number): string;
/**
 * Converte entrada de texto "bancária" para número.
 *
 * Remove todos os caracteres não numéricos e aplica a quantidade de casas decimais.
 * Ex: "1234" com decimals=2 => 12.34; com decimals=4 => 0.1234
 */
declare function parseBankingInputBR(value: string, decimals?: number): number;

export { formatNumberBR, parseBankingInputBR };
