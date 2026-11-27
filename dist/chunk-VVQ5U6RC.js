import { ANTHROPIC_API_URL } from './chunk-BNFIYF3U.js';
import { fetchWithKeyFailover, createKeyFailoverFetch, requireAiProviderKeyOrder } from './chunk-GJFUJJ4L.js';
import { AiProviderError } from './chunk-VIA2PAW3.js';
import { AI_REASONING_LEVELS } from './chunk-L4LATXDH.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { createAnthropic } from '@ai-sdk/anthropic';

var ANTHROPIC_VERSION = "2023-06-01";
var LABEL = "Anthropic";
function anthropicSupportsReasoning(id) {
  return !/^claude-(instant|2|3-(?!7))/i.test(id);
}
function toAnthropicModel(raw) {
  return {
    id: raw.id,
    name: raw.display_name ?? raw.id,
    variants: anthropicSupportsReasoning(raw.id) ? [...AI_REASONING_LEVELS] : [],
    group: null,
    contextWindow: raw.max_input_tokens ?? null,
    free: false
  };
}
async function listAnthropicModels(signal, key) {
  const models = [];
  let afterId;
  let keys = key ? [key] : void 0;
  do {
    const url = `${ANTHROPIC_API_URL}/models?limit=1000${afterId ? `&after_id=${encodeURIComponent(afterId)}` : ""}`;
    let res;
    try {
      const result = await fetchWithKeyFailover("ai_anthropic", LABEL, (attempt) => debugFetch(integrationDebug("ai_anthropic"), LABEL, url, { headers: { "x-api-key": attempt.apiKey, "anthropic-version": ANTHROPIC_VERSION }, cache: "no-store", signal }), { keys });
      res = result.response;
      keys = [result.key];
    } catch (error) {
      if (error instanceof AiProviderError) throw error;
      throw new AiProviderError(`N\xE3o foi poss\xEDvel conectar \xE0 Anthropic: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (res.status === 401 || res.status === 403) throw new AiProviderError(`A Anthropic recusou a API key (HTTP ${res.status})`);
    if (!res.ok) throw new AiProviderError(`A Anthropic respondeu HTTP ${res.status}`);
    const body = await res.json();
    models.push(...body.data ?? []);
    afterId = body.has_more && body.last_id ? body.last_id : void 0;
  } while (afterId);
  return models.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")).map(toAnthropicModel);
}
async function createAnthropicProvider() {
  const keys = createKeyFailoverFetch({ order: await requireAiProviderKeyOrder("ai_anthropic", LABEL), label: LABEL });
  return { provider: createAnthropic({ apiKey: keys.initialApiKey, fetch: keys.fetch }), currentKeyId: () => keys.current().id };
}

export { anthropicSupportsReasoning, createAnthropicProvider, listAnthropicModels, toAnthropicModel };
