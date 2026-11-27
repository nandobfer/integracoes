import { USAGE_KEY_PATTERN, USAGE_KEY_ALL } from './chunk-22T3X5KR.js';
import { isCustomAiProviderId } from './chunk-JUPN2MWD.js';
import { parseISO, isValid, endOfDay, startOfDay } from 'date-fns';
import { z } from 'zod';

var optionalDate = z.preprocess((value) => value === "" || value === null ? void 0 : value, z.iso.datetime({ offset: true, error: "Data inv\xE1lida" }).optional());
var optionalKey = z.preprocess(
  (value) => value === "" || value === null ? void 0 : value,
  z.string().regex(USAGE_KEY_PATTERN, "Chave de API inv\xE1lida").optional()
);
var usageQuerySchema = z.object({ from: optionalDate, to: optionalDate, apiKey: optionalKey }).refine(
  (query) => !query.from || !query.to || new Date(query.from) <= new Date(query.to),
  { message: "O in\xEDcio do per\xEDodo deve ser anterior ao fim", path: ["to"] }
);
function usageRangeQuery(from, to) {
  const convert = (value, end2) => {
    if (!value) return void 0;
    const date = parseISO(value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !isValid(date)) return null;
    return (end2 ? endOfDay(date) : startOfDay(date)).toISOString();
  };
  const start = convert(from, false);
  const end = convert(to, true);
  if (start === null || end === null) return null;
  const parsed = usageQuerySchema.safeParse({ from: start, to: end });
  return parsed.success ? parsed.data : null;
}
function withUsageKey(query, apiKey) {
  if (!query) return null;
  return apiKey && apiKey !== USAGE_KEY_ALL ? { ...query, apiKey } : query;
}
var USAGE_PROVIDER_IDS = ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
function isUsageProviderId(value) {
  return USAGE_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
var USAGE_PROVIDERS_WITH_COST = ["opencode-go"];
function usageProviderReportsCost(value) {
  return USAGE_PROVIDERS_WITH_COST.includes(value) || isCustomAiProviderId(value);
}
var UNITS = [
  { divisor: 1e12, suffix: "T" },
  { divisor: 1e9, suffix: "B" },
  { divisor: 1e6, suffix: "M" },
  { divisor: 1e3, suffix: "k" }
];
var compact = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
function formatTokensCompact(value) {
  const unit = UNITS.find((candidate) => Math.abs(value) >= candidate.divisor);
  if (!unit) return compact.format(value);
  const scaled = value / unit.divisor;
  const index = UNITS.indexOf(unit);
  if (index > 0 && Math.abs(Number(scaled.toFixed(3))) >= 1e3) {
    return `${compact.format(scaled / 1e3)}${UNITS[index - 1].suffix}`;
  }
  return `${compact.format(scaled)}${unit.suffix}`;
}
var formatTokens = (value) => new Intl.NumberFormat("pt-BR").format(value);
var formatUsd = (value) => new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 4,
  maximumFractionDigits: 9
}).format(value);

export { USAGE_PROVIDERS_WITH_COST, USAGE_PROVIDER_IDS, formatTokens, formatTokensCompact, formatUsd, isUsageProviderId, usageProviderReportsCost, usageQuerySchema, usageRangeQuery, withUsageKey };
