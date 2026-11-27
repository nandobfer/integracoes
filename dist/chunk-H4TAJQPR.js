import { brasiliaDateKey } from './chunk-AS4KNQIQ.js';
import { addDays } from './chunk-2523TAMZ.js';
import { fail, describeFetchError } from './chunk-Z22ZR6DJ.js';

// src/integrations/ia/features/ai-billing/server/testers.ts
var testFxPtax = async ({ emit, signal }) => {
  const { fetchPtaxPeriod } = await import('./modules/integrations/ia/features/ai-billing/server/fx.js');
  const today = brasiliaDateKey(/* @__PURE__ */ new Date());
  const from = addDays(today, -10);
  emit("step", `Lendo a PTAX de ${from} a ${today} (CotacaoDolarPeriodo)`);
  let quotes;
  try {
    quotes = await fetchPtaxPeriod(from, today, signal);
  } catch (error) {
    fail(`N\xE3o foi poss\xEDvel ler a PTAX: ${describeFetchError(error)}`);
  }
  const last = quotes[quotes.length - 1];
  if (!last) fail("O servi\xE7o PTAX n\xE3o devolveu cota\xE7\xE3o nos \xFAltimos 10 dias");
  emit("success", `${quotes.length} cota\xE7\xE3o(\xF5es); \xFAltima: R$ ${last.usdBrl.toLocaleString("pt-BR", { minimumFractionDigits: 4 })} em ${last.date}`);
  return `PTAX dispon\xEDvel (\xFAltima em ${last.date})`;
};
var testModelsDev = async ({ emit, signal }) => {
  const { loadModelsDevCatalog } = await import('./modules/integrations/ia/ai/pricing/server.js');
  emit("step", "Lendo o cat\xE1logo de pre\xE7os do models.dev");
  const copy = await loadModelsDevCatalog(signal, { fresh: true }).catch((error) => fail(`N\xE3o foi poss\xEDvel ler o models.dev: ${describeFetchError(error)}`));
  if (!copy) fail("O models.dev n\xE3o respondeu e n\xE3o h\xE1 c\xF3pia anterior do cat\xE1logo");
  const counts = Object.entries(copy.data).map(([provider, models]) => `${provider}: ${Object.keys(models ?? {}).length}`);
  emit("success", `Modelos com pre\xE7o \u2014 ${counts.join(" \xB7 ")}`);
  const ageMs = Date.now() - Date.parse(copy.at);
  if (ageMs > 6e4) fail(`O models.dev n\xE3o respondeu agora; vale a c\xF3pia de ${copy.at}`);
  return `Cat\xE1logo de pre\xE7os dispon\xEDvel (${counts.join(", ")})`;
};

export { testFxPtax, testModelsDev };
