import { ptaxPeriodUrl, parsePtaxPeriod, addDays, fillCalendarRates } from './chunk-475AS5IC.js';
import { brasiliaDateKey } from './chunk-H6DPI6MI.js';
import { AI_BILLING_UPDATED_EVENT } from './chunk-OHJZYKOL.js';
import { dbConnect, publishAppEvent, loggerFor } from './chunk-NH4MSVIR.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { getIntegrationConfig } from './chunk-6UWZWFFF.js';
import './chunk-FNJARSFE.js';
import './chunk-3XECGDTX.js';
import './chunk-TKNWVJ6Q.js';
import './chunk-LY27AQUQ.js';
import './chunk-W2OY6UOL.js';
import './chunk-572SWGSS.js';
import { Schema, models, model } from 'mongoose';

var FxRateDailySchema = new Schema(
  {
    date: { type: String, required: true, unique: true },
    usdBrl: { type: Number, required: true },
    quotedDate: { type: String, required: true },
    fetchedAt: { type: Date, default: () => /* @__PURE__ */ new Date() }
  },
  { collection: "fx_rates_daily", versionKey: false }
);
if (process.env.NODE_ENV === "development") {
  delete models.FxRateDaily;
}
var FxRateDaily = models.FxRateDaily || model("FxRateDaily", FxRateDailySchema);

// src/integrations/ia/features/ai-billing/server/fx.ts
var log = () => loggerFor({ feature: "ai-billing", source: "ptax" });
var FX_TIMEOUT_MS = 15e3;
async function fetchPtaxPeriod(from, to, signal) {
  const { baseUrl } = await getIntegrationConfig("fx_ptax");
  const timeout = AbortSignal.timeout(FX_TIMEOUT_MS);
  const res = await debugFetch(integrationDebug("fx_ptax"), "PTAX", ptaxPeriodUrl(baseUrl, from, to), {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout
  });
  if (!res.ok) throw new Error(`O servi\xE7o PTAX respondeu HTTP ${res.status}`);
  return parsePtaxPeriod(await res.json());
}
async function fillFxRates(from, to, signal) {
  await dbConnect();
  const today = brasiliaDateKey(/* @__PURE__ */ new Date());
  const end = to > today ? today : to;
  if (end < from) return 0;
  const quotes = await fetchPtaxPeriod(addDays(from, -7), end, signal);
  const seed = [...quotes].reverse().find((quote) => quote.date < from) ?? null;
  const rows = fillCalendarRates(quotes, from, end, seed).filter((row) => row.date < today || row.quotedDate === row.date);
  if (!rows.length) return 0;
  await FxRateDaily.bulkWrite(rows.map((row) => ({ updateOne: { filter: { date: row.date }, update: { $set: { usdBrl: row.usdBrl, quotedDate: row.quotedDate, fetchedAt: /* @__PURE__ */ new Date() } }, upsert: true } })));
  return rows.length;
}
async function loadFxRates(from, to) {
  await dbConnect();
  const docs = await FxRateDaily.find({ date: { $gte: addDays(from, -7), $lte: to } }).sort({ date: 1 }).lean();
  const known = new Map(docs.map((doc) => [doc.date, doc.usdBrl]));
  const rates = /* @__PURE__ */ new Map();
  const missing = [];
  const today = brasiliaDateKey(/* @__PURE__ */ new Date());
  let last = null;
  for (let date = addDays(from, -7); date <= to; date = addDays(date, 1)) {
    const own = known.get(date);
    if (own !== void 0) last = own;
    if (date < from) continue;
    if (own !== void 0) rates.set(date, own);
    else if (date >= today && last !== null) rates.set(date, last);
    else missing.push(date);
  }
  return { rates, missing };
}
var inflight = /* @__PURE__ */ new Set();
function requestFxBackfill(missing) {
  if (!missing.length) return;
  const from = missing[0];
  const to = missing[missing.length - 1];
  const key = `${from}:${to}`;
  if (inflight.has(key)) return;
  inflight.add(key);
  void fillFxRates(from, to).then(async (count) => {
    if (count > 0) await publishAppEvent(AI_BILLING_UPDATED_EVENT, { kind: "fx" });
  }).catch((error) => log().warn({ from, to, err: error instanceof Error ? error.message : String(error) }, "[ai-billing] preenchimento da PTAX falhou")).finally(() => inflight.delete(key));
}
async function runFxPtaxRoutine() {
  const today = brasiliaDateKey(/* @__PURE__ */ new Date());
  const from = addDays(today, -45);
  await dbConnect();
  const have = new Set((await FxRateDaily.find({ date: { $gte: from, $lte: today } }).select({ date: 1 }).lean()).map((doc) => doc.date));
  let first = null;
  for (let date = from; date <= today; date = addDays(date, 1)) {
    if (!have.has(date)) {
      first = date;
      break;
    }
  }
  if (!first) return "PTAX em dia";
  const count = await fillFxRates(first, today);
  if (count > 0) await publishAppEvent(AI_BILLING_UPDATED_EVENT, { kind: "fx" }).catch(() => void 0);
  const latest = await FxRateDaily.findOne({}).sort({ date: -1 }).lean();
  return `${count} dia(s) gravado(s)${latest ? `; \xFAltima cota\xE7\xE3o R$ ${latest.usdBrl.toLocaleString("pt-BR", { minimumFractionDigits: 4 })} (${latest.quotedDate})` : ""}`;
}

export { fetchPtaxPeriod, fillFxRates, loadFxRates, requestFxBackfill, runFxPtaxRoutine };
