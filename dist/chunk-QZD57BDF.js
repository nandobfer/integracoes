// src/integrations/ia/ai/pricing/deepseek.ts
var range = (from, days) => Array.from({ length: days }, (_, index) => new Date(Date.parse(`${from}T00:00:00Z`) + index * 864e5).toISOString().slice(0, 10));
var DEEPSEEK_DEFAULT_HOLIDAYS = [
  // 2026
  ...range("2026-01-01", 3),
  ...range("2026-02-15", 9),
  ...range("2026-04-04", 3),
  ...range("2026-05-01", 5),
  ...range("2026-06-19", 3),
  ...range("2026-09-25", 3),
  ...range("2026-10-01", 7),
  // 2027
  ...range("2027-01-01", 3),
  ...range("2027-02-05", 9),
  ...range("2027-04-03", 3),
  ...range("2027-05-01", 5),
  "2027-06-09",
  "2027-09-15",
  ...range("2027-10-01", 7)
];
var DEEPSEEK_DEFAULT_HOLIDAYS_TEXT = DEEPSEEK_DEFAULT_HOLIDAYS.join("\n");
var rates = (cacheHit, cacheMiss, output) => ({ inputPerMTok: cacheMiss, cacheReadPerMTok: cacheHit, cacheWritePerMTok: cacheMiss, outputPerMTok: output });
var DEEPSEEK_TABLE = {
  "deepseek-flash": { peak: rates(6e-3, 0.3, 1.2), offPeak: rates(3e-3, 0.15, 0.6) },
  "deepseek-v4-pro": { peak: rates(0.044, 1.32, 3.96), offPeak: rates(0.022, 0.66, 1.98) }
};
var ALIASES = {
  "deepseek-v4-flash": "deepseek-flash",
  "deepseek-v4-flash-vision-exp": "deepseek-flash"
};
function deepseekTableModel(model) {
  const id = model.trim().toLowerCase();
  if (DEEPSEEK_TABLE[id]) return id;
  return ALIASES[id] ?? null;
}
var PEAK_WINDOWS = [
  [1, 4],
  [6, 10]
];
var BEIJING_OFFSET_MS = 8 * 60 * 6e4;
function beijingDateKey(at) {
  return new Date(at.getTime() + BEIJING_OFFSET_MS).toISOString().slice(0, 10);
}
function parseHolidayList(text) {
  const dates = /* @__PURE__ */ new Set();
  for (const token of (text ?? "").split(/[\s,;]+/)) if (/^\d{4}-\d{2}-\d{2}$/.test(token)) dates.add(token);
  return dates;
}
function isDeepseekPeak(at, holidays = /* @__PURE__ */ new Set()) {
  const weekday = at.getUTCDay();
  if (weekday === 0 || weekday === 6) return false;
  if (holidays.has(beijingDateKey(at))) return false;
  const hour = at.getUTCHours();
  return PEAK_WINDOWS.some(([from, to]) => hour >= from && hour < to);
}
function deepseekPrice(model, at, holidays = /* @__PURE__ */ new Set()) {
  const id = deepseekTableModel(model);
  if (!id) return null;
  const peak = isDeepseekPeak(at, holidays);
  const table = DEEPSEEK_TABLE[id];
  return { source: "deepseek-table", tiers: [{ maxContext: null, rates: peak ? table.peak : table.offPeak }], label: peak ? "peak" : "off-peak", catalogAt: null };
}

// src/integrations/ia/constants.ts
var OPENCODE_DEFAULT_URL = "http://127.0.0.1:4096";
var FX_PTAX_DEFAULT_URL = "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata";
var MODELS_DEV_DEFAULT_CATALOG_URL = "https://models.dev/api.json";

export { DEEPSEEK_DEFAULT_HOLIDAYS_TEXT, FX_PTAX_DEFAULT_URL, MODELS_DEV_DEFAULT_CATALOG_URL, OPENCODE_DEFAULT_URL, deepseekPrice, parseHolidayList };
