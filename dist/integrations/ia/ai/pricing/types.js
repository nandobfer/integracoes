/**
 * Custo de tabela das chamadas de IA (OPE-203, módulo PURO): tipos comuns às fontes de preço (tabela oficial do
 * DeepSeek, catálogo do models.dev, catálogo do Command Code e o custo informado pela resposta do OpenCode Go).
 * Preços sempre em US$ por 1M de tokens; custo desconhecido é `null` (nunca zero).
 */
export const PRICE_SOURCES = ["deepseek-table", "models.dev", "command-code-catalog", "opencode-go-response", "vercel-gateway-response"];
export const PRICE_SOURCE_LABELS = {
    "deepseek-table": "Tabela oficial do DeepSeek",
    "models.dev": "Catálogo do models.dev",
    "command-code-catalog": "Catálogo do Command Code",
    "opencode-go-response": "Resposta do OpenCode Go",
    "vercel-gateway-response": "Resposta do Vercel AI Gateway",
};
