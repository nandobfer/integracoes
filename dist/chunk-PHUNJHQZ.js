import { OPENAI_API_URL } from './chunk-7WOC3CLC.js';
import { createKeyFailoverFetch, requireAiProviderKeyOrder, fetchWithKeyFailover } from './chunk-PELDLOKP.js';
import { AiProviderError } from './chunk-FH4HXNFN.js';
import { AI_REASONING_LEVELS } from './chunk-JUPN2MWD.js';
import { debugFetch, integrationDebug } from './chunk-F4GPHRGW.js';
import { createOpenAI } from '@ai-sdk/openai';

var LABEL = "OpenAI";
function isOpenaiTextModel(id) {
  return /^(gpt-|o\d|chatgpt-)/i.test(id) && !/(embedding|tts|whisper|dall-e|image|realtime|audio|transcribe|moderation|search|instruct|sora)/i.test(id);
}
function openaiSupportsReasoning(id) {
  if (/^o\d/i.test(id)) return true;
  const gpt = /^gpt-(\d+)/i.exec(id);
  return gpt !== null && Number(gpt[1]) >= 5 && !/-chat/i.test(id);
}
function toOpenaiModel(raw) {
  return {
    id: raw.id,
    name: raw.id,
    variants: openaiSupportsReasoning(raw.id) ? [...AI_REASONING_LEVELS] : [],
    group: null,
    contextWindow: null,
    free: false
  };
}
async function fetchOpenaiModelsRaw(signal, key) {
  let res;
  try {
    res = (await fetchWithKeyFailover("ai_openai", LABEL, (attempt) => debugFetch(integrationDebug("ai_openai"), LABEL, `${OPENAI_API_URL}/models`, { headers: { Authorization: `Bearer ${attempt.apiKey}` }, cache: "no-store", signal }), { keys: key ? [key] : void 0 })).response;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw new AiProviderError(`N\xE3o foi poss\xEDvel conectar \xE0 OpenAI: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (res.status === 401 || res.status === 403) throw new AiProviderError(`A OpenAI recusou a API key (HTTP ${res.status})`);
  if (!res.ok) throw new AiProviderError(`A OpenAI respondeu HTTP ${res.status}`);
  const body = await res.json();
  return body.data ?? [];
}
var newestFirst = (a, b) => (b.created ?? 0) - (a.created ?? 0) || a.id.localeCompare(b.id);
async function listOpenaiModels(signal, key) {
  return (await fetchOpenaiModelsRaw(signal, key)).filter((model) => isOpenaiTextModel(model.id)).sort(newestFirst).map(toOpenaiModel);
}
async function listOpenaiEmbeddingModels(signal) {
  return (await fetchOpenaiModelsRaw(signal)).filter((model) => /embedding/i.test(model.id)).sort(newestFirst).map((model) => ({ ...toOpenaiModel(model), variants: [] }));
}
async function createOpenaiProvider() {
  const keys = createKeyFailoverFetch({ order: await requireAiProviderKeyOrder("ai_openai", LABEL), label: LABEL });
  return { provider: createOpenAI({ apiKey: keys.initialApiKey, fetch: keys.fetch }), currentKeyId: () => keys.current().id };
}

export { createOpenaiProvider, isOpenaiTextModel, listOpenaiEmbeddingModels, listOpenaiModels, openaiSupportsReasoning, toOpenaiModel };
