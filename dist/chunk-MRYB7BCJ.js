import { recordJevUsage } from './chunk-YE6A3KUD.js';
import { fetchWithKeyFailover, AiKeysExhaustedError } from './chunk-PELDLOKP.js';
import { AiProviderError } from './chunk-FH4HXNFN.js';
import { debugFetch, integrationDebug } from './chunk-F4GPHRGW.js';

// src/integrations/ia/ai/jev.ts
var JEV_API_URL = "https://api.typesafe.ai/v1";
var LABEL = "JEV";
function toJevModel(raw) {
  return {
    id: raw.name,
    name: raw.name,
    // O JEV não expõe variantes por modelo.
    variants: [],
    group: null,
    contextWindow: null,
    free: false
  };
}
async function listJevModels(signal, key) {
  let res;
  try {
    const call = (attempt) => debugFetch(integrationDebug("ai_jev"), LABEL, `${JEV_API_URL}/models`, {
      headers: { Authorization: `Bearer ${attempt.apiKey}`, Accept: "application/json" },
      cache: "no-store",
      signal
    });
    res = (await fetchWithKeyFailover("ai_jev", LABEL, call, { keys: key ? [key] : void 0 })).response;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw new AiProviderError(`N\xE3o foi poss\xEDvel conectar ao JEV: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (res.status === 401 || res.status === 403) throw new AiProviderError(`O JEV recusou a API key (HTTP ${res.status})`);
  if (!res.ok) throw new AiProviderError(`O JEV respondeu HTTP ${res.status}`);
  const body = await res.json();
  return (body.models ?? []).map(toJevModel);
}
async function askJevSystemOne(input) {
  const startedAt = Date.now();
  let body;
  let failure = null;
  let apiKeyId = null;
  try {
    let res;
    try {
      const result = await fetchWithKeyFailover("ai_jev", LABEL, (key) => {
        apiKeyId = key.id;
        return debugFetch(integrationDebug("ai_jev"), LABEL, `${JEV_API_URL}/systemone`, {
          method: "POST",
          headers: { Authorization: `Bearer ${key.apiKey}`, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ model: input.model, state: input.state, questions: input.questions }),
          cache: "no-store",
          signal: input.signal
        });
      });
      res = result.response;
      apiKeyId = result.key.id;
    } catch (error) {
      if (error instanceof AiKeysExhaustedError) apiKeyId = error.lastKeyId;
      if (error instanceof AiProviderError) throw error;
      throw new AiProviderError(`N\xE3o foi poss\xEDvel conectar ao JEV: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (res.status === 401 || res.status === 403) throw new AiProviderError(`O JEV recusou a API key (HTTP ${res.status})`);
    if (res.status === 400 || res.status === 422) throw new AiProviderError(`O JEV recusou a requisi\xE7\xE3o (HTTP ${res.status}): confira o modelo e as perguntas`);
    if (!res.ok) throw new AiProviderError(`O JEV respondeu HTTP ${res.status}`);
    body = await res.json();
    if (!body?.answers) throw new AiProviderError("O JEV n\xE3o devolveu respostas");
    return body;
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error);
    throw error;
  } finally {
    await recordJevUsage({
      ...input.tracking,
      model: body?.model || input.model,
      ok: failure === null,
      error: failure,
      durationMs: Date.now() - startedAt,
      usage: body?.usage,
      apiKeyId
    });
  }
}

export { JEV_API_URL, askJevSystemOne, listJevModels, toJevModel };
