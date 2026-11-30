import { isCustomAiProviderId } from "../../ai/providers.js";
import { endOfDay, isValid, parseISO, startOfDay } from "date-fns";
import { z } from "zod";
import { USAGE_KEY_ALL, USAGE_KEY_PATTERN } from "./usage-key-filter.js";
/**
 * Consumo medido dos provedores de IA que não têm painel próprio (`ai_consumption_logs`).
 * O OpenCode e o JEV têm rotas e cards próprios; aqui ficam os provedores diretos
 * (Gemini, Anthropic, OpenAI, DeepSeek e Command Code), que informam tokens mas não custo, e o OpenCode Go, que
 * informa o custo de cada resposta (cobrado + cota da assinatura).
 */
const optionalDate = z.preprocess((value) => (value === "" || value === null ? undefined : value), z.iso.datetime({ offset: true, error: "Data inválida" }).optional());
/** Filtro por chave de API (OPE-155): `all`, id da chave, `none` (sem chave identificada) ou `removed`. */
const optionalKey = z.preprocess((value) => (value === "" || value === null ? undefined : value), z.string().regex(USAGE_KEY_PATTERN, "Chave de API inválida").optional());
export const usageQuerySchema = z.object({ from: optionalDate, to: optionalDate, apiKey: optionalKey }).refine((query) => !query.from || !query.to || new Date(query.from) <= new Date(query.to), { message: "O início do período deve ser anterior ao fim", path: ["to"] });
/** Datas do calendário são locais; a API recebe instantes ISO, incluindo o dia final inteiro. */
export function usageRangeQuery(from, to) {
    const convert = (value, end) => {
        if (!value)
            return undefined;
        const date = parseISO(value);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !isValid(date))
            return null;
        return (end ? endOfDay(date) : startOfDay(date)).toISOString();
    };
    const start = convert(from, false);
    const end = convert(to, true);
    if (start === null || end === null)
        return null;
    const parsed = usageQuerySchema.safeParse({ from: start, to: end });
    return parsed.success ? parsed.data : null;
}
/** Junta o filtro de chave ao período (`all` não vai na query). */
export function withUsageKey(query, apiKey) {
    if (!query)
        return null;
    return apiKey && apiKey !== USAGE_KEY_ALL ? { ...query, apiKey } : query;
}
/** Provedores diretos com aba Consumo (o OpenCode e o JEV têm rotas fixas). */
export const USAGE_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "vercel-gateway"];
export function isUsageProviderId(value) {
    return USAGE_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
/** Provedores desta rota que informam custo (a coluna Custo só aparece neles). */
export const USAGE_PROVIDERS_WITH_COST = ["opencode-go", "vercel-gateway"];
export function usageProviderReportsCost(value) {
    return USAGE_PROVIDERS_WITH_COST.includes(value) || isCustomAiProviderId(value);
}
export { AI_CONSUMPTION_ORIGIN_LABELS, aiConsumptionOriginLabel } from "../../config.js";
const UNITS = [
    { divisor: 1e12, suffix: "T" },
    { divisor: 1e9, suffix: "B" },
    { divisor: 1e6, suffix: "M" },
    { divisor: 1e3, suffix: "k" },
];
const compact = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
/**
 * Tokens abreviados com até 3 casas decimais, sem zeros à direita (`1000` → `1k`,
 * `1234` → `1,234k`, `2500000` → `2,5M`). Abaixo de mil o número aparece inteiro.
 */
export function formatTokensCompact(value) {
    const unit = UNITS.find((candidate) => Math.abs(value) >= candidate.divisor);
    if (!unit)
        return compact.format(value);
    const scaled = value / unit.divisor;
    // 999.999,6 tokens arredondam para 1.000k; promove para a unidade seguinte em vez de mostrar 1.000k.
    const index = UNITS.indexOf(unit);
    if (index > 0 && Math.abs(Number(scaled.toFixed(3))) >= 1000) {
        return `${compact.format(scaled / 1000)}${UNITS[index - 1].suffix}`;
    }
    return `${compact.format(scaled)}${unit.suffix}`;
}
/** Número completo, para o `title` das células abreviadas. */
export const formatTokens = (value) => new Intl.NumberFormat("pt-BR").format(value);
export const formatUsd = (value) => new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "USD", minimumFractionDigits: 4, maximumFractionDigits: 9,
}).format(value);
