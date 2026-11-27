import { DEEPSEEK_API_URL } from './chunk-BNFIYF3U.js';
import { fetchWithKeyFailover, createKeyFailoverFetch, requireAiProviderKeyOrder } from './chunk-GJFUJJ4L.js';
import { AiProviderError } from './chunk-VIA2PAW3.js';
import { AI_REASONING_LEVELS } from './chunk-L4LATXDH.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { createDeepSeek } from '@ai-sdk/deepseek';

var LABEL = "DeepSeek";
function deepseekSupportsReasoning(id) {
  return !/-chat$/i.test(id);
}
function toDeepseekModel(raw) {
  return {
    id: raw.id,
    name: raw.id,
    variants: deepseekSupportsReasoning(raw.id) ? [...AI_REASONING_LEVELS] : [],
    group: null,
    contextWindow: null,
    free: false
  };
}
async function listDeepseekModels(signal, key) {
  let res;
  try {
    res = (await fetchWithKeyFailover("ai_deepseek", LABEL, (attempt) => debugFetch(integrationDebug("ai_deepseek"), LABEL, `${DEEPSEEK_API_URL}/models`, { headers: { Authorization: `Bearer ${attempt.apiKey}` }, cache: "no-store", signal }), { keys: key ? [key] : void 0 })).response;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw new AiProviderError(`N\xE3o foi poss\xEDvel conectar \xE0 DeepSeek: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (res.status === 401 || res.status === 403) throw new AiProviderError(`A DeepSeek recusou a API key (HTTP ${res.status})`);
  if (!res.ok) throw new AiProviderError(`A DeepSeek respondeu HTTP ${res.status}`);
  const body = await res.json();
  return (body.data ?? []).map(toDeepseekModel).sort((a, b) => a.id.localeCompare(b.id));
}
async function createDeepseekProvider() {
  const keys = createKeyFailoverFetch({ order: await requireAiProviderKeyOrder("ai_deepseek", LABEL), label: LABEL });
  return { provider: createDeepSeek({ apiKey: keys.initialApiKey, fetch: keys.fetch }), currentKeyId: () => keys.current().id };
}

export { createDeepseekProvider, deepseekSupportsReasoning, listDeepseekModels, toDeepseekModel };
