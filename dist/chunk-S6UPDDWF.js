import { GEMINI_API_URL } from './chunk-BNFIYF3U.js';
import { createKeyFailoverFetch, requireAiProviderKeyOrder, fetchWithKeyFailover } from './chunk-GJFUJJ4L.js';
import { AiProviderError } from './chunk-VIA2PAW3.js';
import { GEMINI_THINKING_LEVELS } from './chunk-L4LATXDH.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { createGoogleGenerativeAI } from '@ai-sdk/google';

var LABEL = "Gemini";
function toGeminiModel(raw) {
  return {
    id: raw.name.replace(/^models\//, ""),
    name: raw.displayName ?? raw.name.replace(/^models\//, ""),
    variants: raw.thinking ? [...GEMINI_THINKING_LEVELS] : [],
    group: null,
    contextWindow: raw.inputTokenLimit ?? null,
    free: false
  };
}
async function fetchGeminiModelsRaw(signal, key) {
  const models = [];
  let pageToken;
  let keys = key ? [key] : void 0;
  do {
    const url = `${GEMINI_API_URL}/models?pageSize=1000${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
    let res;
    try {
      const result = await fetchWithKeyFailover("ai_gemini", LABEL, (attempt) => debugFetch(integrationDebug("ai_gemini"), LABEL, url, { headers: { "x-goog-api-key": attempt.apiKey }, cache: "no-store", signal }), { keys });
      res = result.response;
      keys = [result.key];
    } catch (error) {
      if (error instanceof AiProviderError) throw error;
      throw new AiProviderError(`N\xE3o foi poss\xEDvel conectar ao Gemini: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (res.status === 400 || res.status === 401 || res.status === 403) throw new AiProviderError(`O Gemini recusou a API key (HTTP ${res.status})`);
    if (!res.ok) throw new AiProviderError(`O Gemini respondeu HTTP ${res.status}`);
    const body = await res.json();
    models.push(...body.models ?? []);
    pageToken = body.nextPageToken;
  } while (pageToken);
  return models;
}
async function listGeminiModels(signal, key) {
  return (await fetchGeminiModelsRaw(signal, key)).filter((model) => model.supportedGenerationMethods?.includes("generateContent") && /gemini|gemma/i.test(model.name) && !/(embedding|image|tts|audio|live)/i.test(model.name)).map(toGeminiModel).sort((a, b) => b.id.localeCompare(a.id));
}
async function listGeminiEmbeddingModels(signal) {
  return (await fetchGeminiModelsRaw(signal)).filter((model) => model.supportedGenerationMethods?.includes("embedContent")).map((model) => ({ ...toGeminiModel(model), variants: [] })).sort((a, b) => b.id.localeCompare(a.id));
}
async function createGeminiProvider() {
  const keys = createKeyFailoverFetch({ order: await requireAiProviderKeyOrder("ai_gemini", LABEL), label: LABEL });
  return { provider: createGoogleGenerativeAI({ apiKey: keys.initialApiKey, fetch: keys.fetch }), currentKeyId: () => keys.current().id };
}

export { createGeminiProvider, listGeminiEmbeddingModels, listGeminiModels, toGeminiModel };
