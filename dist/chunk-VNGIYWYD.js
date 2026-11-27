import { GO_CONSOLE_FORMAT_MESSAGE, GO_REQUEST_TIMEOUT_MS, goConsoleStatusMessage } from './chunk-J2GGGCLC.js';
import { OPENCODE_CONSOLE_API_URL, OPENCODE_GO_USER_AGENT } from './chunk-BNFIYF3U.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { z } from 'zod';

var micro = z.coerce.number().finite().nonnegative();
var instant = z.iso.datetime({ offset: true });
var meterSchema = z.object({
  resetsAt: instant.nullish(),
  limitMicroCents: z.coerce.number().finite().positive(),
  usedMicroCents: micro
});
var goStatusSchema = z.object({
  product: z.string().min(1),
  access: z.object({
    startsAt: instant,
    endsAt: instant,
    meters: z.object({ fiveHour: meterSchema, week: meterSchema, month: meterSchema })
  })
});
var goModelsPageSchema = z.object({
  items: z.array(z.object({ model: z.string().min(1), totalCostMicroCents: micro })),
  pageInfo: z.object({ page: z.coerce.number(), pageCount: z.coerce.number() }).optional()
});
var goCostByDaySchema = z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), totalCostMicroCents: micro }));

// src/integrations/ia/features/opencode-quota/server/go-api.ts
var LABEL = "OpenCode Go (Console)";
var MAX_MODEL_PAGES = 10;
var GoConsoleError = class extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
    this.name = "GoConsoleError";
  }
  status;
};
async function consoleGet(apiKey, path, signal) {
  const timeout = AbortSignal.timeout(GO_REQUEST_TIMEOUT_MS);
  let res;
  try {
    res = await debugFetch(integrationDebug("ai_opencode_go"), LABEL, `${OPENCODE_CONSOLE_API_URL}${path}`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json", "User-Agent": OPENCODE_GO_USER_AGENT },
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new GoConsoleError(`N\xE3o foi poss\xEDvel conectar ao Console do OpenCode Go: ${error instanceof Error ? error.message : String(error)}`, null);
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new GoConsoleError(goConsoleStatusMessage(res.status, body), res.status);
  }
  try {
    return await res.json();
  } catch {
    throw new GoConsoleError(GO_CONSOLE_FORMAT_MESSAGE, res.status);
  }
}
async function fetchGoStatus(apiKey, signal) {
  const parsed = goStatusSchema.safeParse(await consoleGet(apiKey, "/go/status", signal));
  if (!parsed.success) throw new GoConsoleError(GO_CONSOLE_FORMAT_MESSAGE, 200);
  return parsed.data;
}
async function fetchGoModelsCost(apiKey, date, signal) {
  const items = [];
  for (let page = 1; page <= MAX_MODEL_PAGES; page++) {
    const parsed = goModelsPageSchema.safeParse(await consoleGet(apiKey, `/usage/models?from=${date}&to=${date}&page=${page}`, signal));
    if (!parsed.success) throw new GoConsoleError(GO_CONSOLE_FORMAT_MESSAGE, 200);
    items.push(...parsed.data.items.map((item) => ({ model: item.model, costMicroCents: item.totalCostMicroCents })));
    if (!parsed.data.pageInfo || page >= parsed.data.pageInfo.pageCount) break;
  }
  return items;
}
async function fetchGoCostByDay(apiKey, from, to, signal) {
  const parsed = goCostByDaySchema.safeParse(await consoleGet(apiKey, `/usage/cost-by-day?from=${from}&to=${to}`, signal));
  if (!parsed.success) throw new GoConsoleError(GO_CONSOLE_FORMAT_MESSAGE, 200);
  return new Map(parsed.data.map((day) => [day.date, day.totalCostMicroCents]));
}

export { GoConsoleError, fetchGoCostByDay, fetchGoModelsCost, fetchGoStatus };
