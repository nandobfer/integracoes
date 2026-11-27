import { getAiProviderKeyPool, createKeyFailoverFetch, fetchWithKeyFailover } from './chunk-GJFUJJ4L.js';
import { AiProviderError } from './chunk-VIA2PAW3.js';
import { customProviderDefinition, createAiCustomProviderSchema, uniqueCustomSlug, slugifyCustomProviderName, AI_CUSTOM_PROVIDER_AUDIT_ENTITY, updateAiCustomProviderSchema, customModelCostUsd, AI_CUSTOM_PROVIDERS_UPDATED_EVENT } from './chunk-5CIDGMXU.js';
import { AI_REASONING_LEVELS, setKnownCustomAiProviders, customAiIntegrationId, customSlugOf, customSlugOfIntegration, customAiProviderId } from './chunk-L4LATXDH.js';
import { loggerFor, dbConnect, DomainError, recordAudit, AcaoAuditoria, publishAppEvent } from './chunk-NH4MSVIR.js';
import { reuseModel, Integration } from './chunk-72BIQCVL.js';
import { createAuditContext } from './chunk-B6DM3TTL.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { fail, stepSignal, describeFetchError, warnResult } from './chunk-T6H7PMPJ.js';
import { invalidateDynamicIntegrations } from './chunk-TKNWVJ6Q.js';
import { invalidateStoredIntegrations } from './chunk-LY27AQUQ.js';
import { Schema } from 'mongoose';

var ModelSchema = new Schema({ id: { type: String, required: true }, label: String, inputUsdPerM: Number, outputUsdPerM: Number }, { _id: false });
var AiCustomProviderSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    baseUrl: { type: String, required: true },
    manualModels: { type: [ModelSchema], default: [] },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true }
  },
  { collection: "ai_custom_providers", versionKey: false, timestamps: true }
);
var AiCustomProvider = reuseModel("AiCustomProvider", AiCustomProviderSchema);

// src/integrations/ia/custom/server.ts
var log = loggerFor({ module: "ai-custom-providers" });
var CACHE_TTL_MS = 1e4;
var cache = null;
var inflight = null;
function toDto(doc) {
  return {
    slug: doc.slug,
    providerId: customAiProviderId(doc.slug),
    integrationId: customAiIntegrationId(doc.slug),
    name: doc.name,
    baseUrl: doc.baseUrl,
    manualModels: (doc.manualModels ?? []).map((model) => ({
      id: model.id,
      ...model.label ? { label: model.label } : {},
      ...typeof model.inputUsdPerM === "number" ? { inputUsdPerM: model.inputUsdPerM } : {},
      ...typeof model.outputUsdPerM === "number" ? { outputUsdPerM: model.outputUsdPerM } : {}
    })),
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString()
  };
}
function invalidateCustomProviders() {
  cache = null;
  invalidateDynamicIntegrations();
}
async function listCustomProviders() {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.list;
  if (!inflight) {
    inflight = (async () => {
      await dbConnect();
      const docs = await AiCustomProvider.find({}).sort({ createdAt: 1 }).lean();
      const list = docs.map(toDto);
      setKnownCustomAiProviders(list);
      cache = { at: Date.now(), list };
      return list;
    })().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}
async function getCustomProvider(slug) {
  return (await listCustomProviders()).find((item) => item.slug === slug) ?? null;
}
async function customProviderDefinitions() {
  return (await listCustomProviders()).map(customProviderDefinition);
}
function auditView(dto) {
  return { name: dto.name, baseUrl: dto.baseUrl, modelos: dto.manualModels.map((model) => model.id) };
}
async function changed(slug, action) {
  invalidateCustomProviders();
  invalidateStoredIntegrations();
  await publishAppEvent(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, { slug, action });
}
async function createCustomProvider(raw, actorId) {
  const parsed = createAiCustomProviderSchema.safeParse(raw);
  if (!parsed.success) throw new DomainError(400, parsed.error.issues[0]?.message ?? "Dados inv\xE1lidos", "VALIDATION_ERROR", parsed.error.issues);
  await dbConnect();
  const taken = new Set((await AiCustomProvider.find({}, { slug: 1 }).lean()).map((doc2) => doc2.slug));
  const slug = uniqueCustomSlug(slugifyCustomProviderName(parsed.data.name), taken);
  const doc = await AiCustomProvider.create({ slug, name: parsed.data.name, baseUrl: parsed.data.baseUrl, manualModels: parsed.data.manualModels, createdBy: actorId, updatedBy: actorId });
  const integrationId = customAiIntegrationId(slug);
  if (!await Integration.exists({ integrationId })) {
    const config = new Integration({ integrationId, environment: "externo", debugMode: false, publicValues: {}, secretValues: {} });
    config.set("_auditContext", createAuditContext(actorId));
    await config.save();
  }
  const dto = toDto(doc.toObject());
  await recordAudit({ userId: actorId, entidade: AI_CUSTOM_PROVIDER_AUDIT_ENTITY, entidadeId: slug, acao: AcaoAuditoria.CRIAR, depois: auditView(dto) });
  log.info({ slug }, "[ai] provedor customizado criado");
  await changed(slug, "created");
  return dto;
}
async function updateCustomProvider(slug, raw, actorId) {
  const parsed = updateAiCustomProviderSchema.safeParse(raw);
  if (!parsed.success) throw new DomainError(400, parsed.error.issues[0]?.message ?? "Dados inv\xE1lidos", "VALIDATION_ERROR", parsed.error.issues);
  await dbConnect();
  const before = await AiCustomProvider.findOne({ slug }).lean();
  if (!before) throw new DomainError(404, "Provedor customizado n\xE3o encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND");
  const update = { ...parsed.data, updatedBy: actorId };
  const after = await AiCustomProvider.findOneAndUpdate({ slug }, { $set: update }, { new: true }).lean();
  const dto = toDto(after);
  await recordAudit({ userId: actorId, entidade: AI_CUSTOM_PROVIDER_AUDIT_ENTITY, entidadeId: slug, acao: AcaoAuditoria.ATUALIZAR, antes: auditView(toDto(before)), depois: auditView(dto) });
  await changed(slug, "updated");
  return dto;
}
async function deleteCustomProvider(slug, actorId) {
  await dbConnect();
  const before = await AiCustomProvider.findOne({ slug }).lean();
  if (!before) throw new DomainError(404, "Provedor customizado n\xE3o encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND");
  await AiCustomProvider.deleteOne({ slug });
  await Integration.deleteOne({ integrationId: customAiIntegrationId(slug) });
  await recordAudit({ userId: actorId, entidade: AI_CUSTOM_PROVIDER_AUDIT_ENTITY, entidadeId: slug, acao: AcaoAuditoria.EXCLUIR, antes: auditView(toDto(before)) });
  log.info({ slug }, "[ai] provedor customizado exclu\xEDdo");
  await changed(slug, "deleted");
}
function authHeaders(key) {
  return key ? { Authorization: `Bearer ${key.apiKey}` } : {};
}
function manualModelDto(model) {
  return { id: model.id, name: model.label || model.id, variants: [], group: null, contextWindow: null, free: model.inputUsdPerM === 0 && model.outputUsdPerM === 0 };
}
async function fetchModels(provider, signal, key) {
  const integrationId = provider.integrationId;
  const url = `${provider.baseUrl}/models`;
  const call = (attempt) => debugFetch(integrationDebug(integrationId), provider.name, url, { headers: { Accept: "application/json", ...authHeaders(attempt) }, cache: "no-store", signal });
  let res;
  try {
    const pool = key ? [key] : await getAiProviderKeyPool(integrationId);
    res = pool.length ? (await fetchWithKeyFailover(integrationId, provider.name, call, { keys: pool })).response : await call(null);
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw new AiProviderError(`N\xE3o foi poss\xEDvel conectar a ${provider.name}: ${describeFetchError(error)}`);
  }
  if (res.status === 404) return { status: 404, ids: [] };
  if (res.status === 401 || res.status === 403) throw new AiProviderError(`${provider.name} recusou a API key (HTTP ${res.status})`);
  if (!res.ok) throw new AiProviderError(`${provider.name} respondeu HTTP ${res.status} em /models`);
  const body = await res.json().catch(() => null);
  const ids = (body?.data ?? []).map((item) => item.id).filter((id) => typeof id === "string" && id.length > 0);
  return { status: res.status, ids };
}
async function listCustomModels(providerId, signal, key) {
  const provider = await getCustomProvider(customSlugOf(providerId));
  if (!provider) throw new AiProviderError("Provedor customizado n\xE3o encontrado");
  const manual = new Map(provider.manualModels.map((model) => [model.id, model]));
  const { ids } = await fetchModels(provider, signal, key);
  const fromEndpoint = ids.filter((id) => !manual.has(id)).map((id) => ({ id, name: id, variants: [], group: null, contextWindow: null, free: false }));
  return [...provider.manualModels.map(manualModelDto), ...fromEndpoint].sort((a, b) => a.name.localeCompare(b.name));
}
async function createCustomModel(providerId, modelId) {
  const provider = await getCustomProvider(customSlugOf(providerId));
  if (!provider) throw new AiProviderError("Provedor customizado n\xE3o encontrado: ele foi exclu\xEDdo?");
  const { createOpenAICompatible } = await import('@ai-sdk/openai-compatible');
  const pool = await getAiProviderKeyPool(provider.integrationId);
  if (pool.length === 0) {
    const client2 = createOpenAICompatible({ name: providerId, baseURL: provider.baseUrl, includeUsage: true });
    return { model: client2.chatModel(modelId), currentKeyId: () => null };
  }
  const keys = createKeyFailoverFetch({ order: pool, label: provider.name });
  const client = createOpenAICompatible({ name: providerId, baseURL: provider.baseUrl, apiKey: keys.initialApiKey, fetch: keys.fetch, includeUsage: true });
  return { model: client.chatModel(modelId), currentKeyId: () => keys.current().id };
}
async function customProviderCostUsd(providerId, modelId, inputTokens, outputTokens) {
  const provider = await getCustomProvider(customSlugOf(providerId));
  return customModelCostUsd(provider?.manualModels.find((model) => model.id === modelId), inputTokens, outputTokens);
}
var CUSTOM_REASONING_LEVELS = AI_REASONING_LEVELS;
var testCustomProvider = async ({ id, emit, signal }) => {
  const slug = customSlugOfIntegration(id);
  const provider = slug ? await getCustomProvider(slug) : null;
  if (!provider) fail("Provedor customizado n\xE3o encontrado");
  const pool = await getAiProviderKeyPool(provider.integrationId);
  emit("info", pool.length ? `${pool.length} chave(s) em uso` : "Sem chave de API: as chamadas v\xE3o sem autentica\xE7\xE3o");
  emit("step", `GET ${provider.baseUrl}/models`);
  let result;
  try {
    result = await fetchModels(provider, stepSignal(signal, 2e4));
  } catch (error) {
    fail(error instanceof AiProviderError ? error.message : describeFetchError(error));
  }
  if (result.status === 404) {
    if (provider.manualModels.length === 0) fail("O servidor n\xE3o publica /models (HTTP 404) e nenhum modelo foi cadastrado \xE0 m\xE3o: cadastre os ids dos modelos");
    emit("warn", `O servidor n\xE3o publica /models (HTTP 404): valem os ${provider.manualModels.length} modelo(s) cadastrado(s) \xE0 m\xE3o`);
    return warnResult(`O servidor n\xE3o publica /models: ${provider.manualModels.length} modelo(s) manual(is)`);
  }
  emit("success", `${result.ids.length} modelo(s) em /models`);
  const total = (/* @__PURE__ */ new Set([...result.ids, ...provider.manualModels.map((model) => model.id)])).size;
  if (total === 0) fail("Nenhum modelo dispon\xEDvel: o servidor n\xE3o listou modelos e nenhum foi cadastrado \xE0 m\xE3o");
  return `${total} modelo(s) dispon\xEDvel(is)`;
};
async function meterCustomModel(model, model_) {
  if (!model_ || model_.inputUsdPerM === void 0 && model_.outputUsdPerM === void 0 || typeof model === "string") return { model, take: () => null };
  const { wrapLanguageModel } = await import('ai');
  let pending = null;
  const add = (usage) => {
    const cost = customModelCostUsd(model_, usage?.inputTokens?.total ?? null, usage?.outputTokens?.total ?? null);
    if (cost !== null) pending = (pending ?? 0) + cost;
  };
  const wrapped = wrapLanguageModel({
    model,
    middleware: {
      specificationVersion: "v4",
      async wrapGenerate({ doGenerate }) {
        const result = await doGenerate();
        add(result.usage);
        return result;
      },
      async wrapStream({ doStream }) {
        const result = await doStream();
        const stream = result.stream.pipeThrough(
          new TransformStream({
            transform(chunk, controller) {
              if (chunk.type === "finish") add(chunk.usage);
              controller.enqueue(chunk);
            }
          })
        );
        return { ...result, stream };
      }
    }
  });
  return {
    model: wrapped,
    take: () => {
      if (pending === null) return null;
      const costUsd = pending;
      pending = null;
      return { costUsd, billing: null };
    }
  };
}
async function customManualModel(providerId, modelId) {
  return (await getCustomProvider(customSlugOf(providerId)))?.manualModels.find((model) => model.id === modelId);
}

export { CUSTOM_REASONING_LEVELS, createCustomModel, createCustomProvider, customManualModel, customProviderCostUsd, customProviderDefinitions, deleteCustomProvider, getCustomProvider, invalidateCustomProviders, listCustomModels, listCustomProviders, meterCustomModel, testCustomProvider, updateCustomProvider };
