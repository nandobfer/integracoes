import { createHash, randomUUID } from "node:crypto";
import { iaModels } from "../models/index.js";
import { persistence } from "../../../server/persistence.js";
import { debugFetch, integrationDebug } from "../../../server/debug.js";
import { invalidateDynamicIntegrations } from "../../../server/registry-runtime.js";
import { AcaoAuditoria, DomainError, dbConnect, loggerFor, publishAppEvent, recordAudit } from "../../../server/services.js";
import { invalidateStoredIntegrations } from "../../../server/store.js";
import { describeFetchError, fail, stepSignal, warnResult } from "../../../server/tester.js";
import { createKeyFailoverFetch, fetchWithKeyFailover, getAiProviderKeyPool } from "../ai/api-keys.js";
import { AiProviderError } from "../ai/errors.js";
import { AI_REASONING_LEVELS, customAiIntegrationId, customAiProviderId, customSlugOf, customSlugOfIntegration, setKnownCustomAiProviders } from "../ai/providers.js";
import { iaServerHooks } from "../server-config.js";
import { AI_CUSTOM_PROVIDER_AUDIT_ENTITY, AI_CUSTOM_PROVIDERS_UPDATED_EVENT, DEFAULT_AI_CUSTOM_END_USER_ID, createAiCustomProviderSchema, customModelCostUsd, extraBodyConflict, mergeCustomRequestBody, normalizeExtraBody, customProviderDefinition, slugifyCustomProviderName, uniqueCustomSlug, updateAiCustomProviderSchema, } from "./pure.js";
/**
 * Provedores customizados OpenAI compatible — SOMENTE servidor: cadastro (criar, editar, excluir),
 * lista de modelos (`GET {baseUrl}/models` + os manuais), geração pelo `@ai-sdk/openai-compatible`
 * com o chaveiro (opcional: sem chave, chama sem `Authorization`) e o custo pelo preço manual.
 */
const log = loggerFor({ module: "ai-custom-providers" });
const CACHE_TTL_MS = 10_000;
let cache = null;
let inflight = null;
/** Parâmetros extras gravados (texto JSON) → objeto; texto corrompido vale como nenhum. */
function readExtraBody(json) {
    if (!json)
        return null;
    try {
        const result = normalizeExtraBody(JSON.parse(json));
        return result.ok ? result.value : null;
    }
    catch {
        return null;
    }
}
function toDto(doc) {
    return {
        slug: doc.slug,
        providerId: customAiProviderId(doc.slug),
        integrationId: customAiIntegrationId(doc.slug),
        name: doc.name,
        baseUrl: doc.baseUrl,
        manualModels: (doc.manualModels ?? []).map((model) => ({
            id: model.id,
            ...(model.label ? { label: model.label } : {}),
            ...(typeof model.inputUsdPerM === "number" ? { inputUsdPerM: model.inputUsdPerM } : {}),
            ...(typeof model.outputUsdPerM === "number" ? { outputUsdPerM: model.outputUsdPerM } : {}),
        })),
        extraBody: readExtraBody(doc.extraBodyJson),
        endUserId: { enabled: doc.endUserId?.enabled === true, field: doc.endUserId?.field || DEFAULT_AI_CUSTOM_END_USER_ID.field },
        createdAt: new Date(doc.createdAt).toISOString(),
        updatedAt: new Date(doc.updatedAt).toISOString(),
    };
}
export function invalidateCustomProviders() {
    cache = null;
    invalidateDynamicIntegrations();
}
/** Provedores customizados (cache curto); também atualiza os nomes conhecidos de `getAiProvider`. */
export async function listCustomProviders() {
    if (cache && Date.now() - cache.at < CACHE_TTL_MS)
        return cache.list;
    if (!inflight) {
        inflight = (async () => {
            await dbConnect();
            const docs = (await iaModels().AiCustomProvider.find({}).sort({ createdAt: 1 }).lean());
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
export async function getCustomProvider(slug) {
    return (await listCustomProviders()).find((item) => item.slug === slug) ?? null;
}
/** Definições das integrações-filhas (`dynamicChildren` do hub de IA). */
export async function customProviderDefinitions() {
    return (await listCustomProviders()).map(customProviderDefinition);
}
/** Auditoria sem os valores do corpo: só se há parâmetros extras e o nome do campo do identificador. */
function auditView(dto) {
    return {
        name: dto.name,
        baseUrl: dto.baseUrl,
        modelos: dto.manualModels.map((model) => model.id),
        parametrosExtras: dto.extraBody !== null,
        identificadorUsuarioFinal: dto.endUserId.enabled ? dto.endUserId.field : "desligado",
    };
}
async function changed(slug, action) {
    invalidateCustomProviders();
    invalidateStoredIntegrations();
    await publishAppEvent(AI_CUSTOM_PROVIDERS_UPDATED_EVENT, { slug, action });
}
/** Tentativas de reservar um slug livre quando outra criação simultânea leva o mesmo (índice único em `slug`). */
const SLUG_ATTEMPTS = 5;
const isDuplicateKey = (error) => Boolean(error && typeof error === "object" && error.code === 11000);
/**
 * Próximo slug livre: sem cadastro **e sem configuração** com o id dele. Uma configuração sem cadastro (órfã de uma
 * exclusão que falhou duas vezes) guarda as chaves de outro endpoint: um cadastro novo nunca a adota pela coincidência
 * do slug e fica com o próximo sufixo.
 */
async function freeSlug(name, taken) {
    const store = await persistence();
    for (;;) {
        const slug = uniqueCustomSlug(slugifyCustomProviderName(name), taken);
        if (!(await store.configs.exists(customAiIntegrationId(slug))))
            return slug;
        taken.add(slug);
    }
}
async function insertWithFreeSlug(data, actorId) {
    for (let attempt = 1;; attempt++) {
        const taken = new Set((await iaModels().AiCustomProvider.find({}, { slug: 1 }).lean()).map((doc) => doc.slug));
        const slug = await freeSlug(data.name, taken);
        try {
            return await iaModels().AiCustomProvider.create({ slug, ...data, createdBy: actorId, updatedBy: actorId });
        }
        catch (error) {
            if (!isDuplicateKey(error))
                throw error;
            if (attempt >= SLUG_ATTEMPTS)
                throw new DomainError(409, "Não foi possível reservar um identificador para o provedor. Tente de novo.", "AI_CUSTOM_PROVIDER_SLUG_CONFLICT");
        }
    }
}
export async function createCustomProvider(raw, actorId) {
    const parsed = createAiCustomProviderSchema.safeParse(raw);
    if (!parsed.success)
        throw new DomainError(400, parsed.error.issues[0]?.message ?? "Dados inválidos", "VALIDATION_ERROR", parsed.error.issues);
    await dbConnect();
    const { extraBody, endUserId, ...rest } = parsed.data;
    const doc = await insertWithFreeSlug({ ...rest, extraBodyJson: extraBody ? JSON.stringify(extraBody) : null, endUserId: endUserId ?? { ...DEFAULT_AI_CUSTOM_END_USER_ID } }, actorId);
    const slug = doc.slug;
    const integrationId = customAiIntegrationId(slug);
    const store = await persistence();
    if (await store.configs.exists(integrationId)) {
        // Uma configuração apareceu para o slug entre a escolha e a gravação: não é deste cadastro, então não é adotada.
        await iaModels().AiCustomProvider.deleteOne({ slug });
        throw new DomainError(409, "Não foi possível reservar um identificador para o provedor. Tente de novo.", "AI_CUSTOM_PROVIDER_SLUG_CONFLICT");
    }
    await store.configs.create(integrationId, actorId);
    const dto = toDto(doc.toObject());
    await recordAudit({ userId: actorId, entidade: AI_CUSTOM_PROVIDER_AUDIT_ENTITY, entidadeId: slug, acao: AcaoAuditoria.CRIAR, depois: auditView(dto) });
    log.info({ slug }, "[ai] provedor customizado criado");
    await changed(slug, "created");
    return dto;
}
export async function updateCustomProvider(slug, raw, actorId) {
    const parsed = updateAiCustomProviderSchema.safeParse(raw);
    if (!parsed.success)
        throw new DomainError(400, parsed.error.issues[0]?.message ?? "Dados inválidos", "VALIDATION_ERROR", parsed.error.issues);
    await dbConnect();
    const before = await iaModels().AiCustomProvider.findOne({ slug }).lean();
    if (!before)
        throw new DomainError(404, "Provedor customizado não encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND");
    const { extraBody, endUserId, ...rest } = parsed.data;
    const beforeDto = toDto(before);
    // Edição parcial: o conflito vale contra o que fica gravado (ex.: só os extras, com o identificador já ligado).
    const conflict = extraBodyConflict(extraBody === undefined ? beforeDto.extraBody : extraBody, endUserId ?? beforeDto.endUserId);
    if (conflict)
        throw new DomainError(400, conflict, "VALIDATION_ERROR", [{ path: ["extraBody"], message: conflict }]);
    const update = {
        ...rest,
        ...(extraBody !== undefined ? { extraBodyJson: extraBody ? JSON.stringify(extraBody) : null } : {}),
        ...(endUserId ? { endUserId } : {}),
        updatedBy: actorId,
    };
    const after = await iaModels().AiCustomProvider.findOneAndUpdate({ slug }, { $set: update }, { new: true }).lean();
    const dto = toDto(after);
    await recordAudit({ userId: actorId, entidade: AI_CUSTOM_PROVIDER_AUDIT_ENTITY, entidadeId: slug, acao: AcaoAuditoria.ATUALIZAR, antes: auditView(beforeDto), depois: auditView(dto) });
    await changed(slug, "updated");
    return dto;
}
/**
 * Exclui o cadastro, a configuração e o chaveiro; o histórico de consumo é mantido. Nenhuma falha perde as chaves nem
 * deixa segredo sem tela:
 * - o cadastro sai primeiro; se isso falhar, nada mudou;
 * - depois sai a configuração (chaves cifradas); se isso falhar, o cadastro é reinserido igual (compensação) e o
 *   provedor volta à lista com as chaves, pronto para excluir de novo;
 * - se até a compensação falhar, a configuração fica guardada (as chaves não se perdem) e o slug fica reservado: um
 *   provedor novo com o mesmo nome ganha outro slug e nunca adota essas chaves (podem ser de outro endpoint).
 */
export async function deleteCustomProvider(slug, actorId) {
    await dbConnect();
    const before = await iaModels().AiCustomProvider.findOne({ slug }).lean();
    if (!before)
        throw new DomainError(404, "Provedor customizado não encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND");
    await iaModels().AiCustomProvider.deleteOne({ slug });
    fallbackEndUserIds.delete(slug);
    try {
        await (await persistence()).configs.remove(customAiIntegrationId(slug));
    }
    catch (error) {
        try {
            await iaModels().AiCustomProvider.create(before);
            invalidateCustomProviders();
        }
        catch (restoreError) {
            log.error({ slug, err: restoreError }, "[ai] provedor customizado: falha ao restaurar o cadastro; a configuração foi mantida e o slug fica reservado");
        }
        throw error;
    }
    await recordAudit({ userId: actorId, entidade: AI_CUSTOM_PROVIDER_AUDIT_ENTITY, entidadeId: slug, acao: AcaoAuditoria.EXCLUIR, antes: auditView(toDto(before)) });
    log.info({ slug }, "[ai] provedor customizado excluído");
    await changed(slug, "deleted");
}
// ---------------------------------------------------------------------------
// Modelos, geração e custo
// ---------------------------------------------------------------------------
function authHeaders(key) {
    return key ? { Authorization: `Bearer ${key.apiKey}` } : {};
}
function manualModelDto(model) {
    return { id: model.id, name: model.label || model.id, variants: [], group: null, contextWindow: null, free: model.inputUsdPerM === 0 && model.outputUsdPerM === 0 };
}
/** `GET {baseUrl}/models`. 404 = o servidor não publica a lista (vale só a manual). */
async function fetchModels(provider, signal, key) {
    const integrationId = provider.integrationId;
    const url = `${provider.baseUrl}/models`;
    const call = (attempt) => debugFetch(integrationDebug(integrationId), provider.name, url, { headers: { Accept: "application/json", ...authHeaders(attempt) }, cache: "no-store", signal });
    let res;
    try {
        const pool = key ? [key] : await getAiProviderKeyPool(integrationId);
        res = pool.length ? (await fetchWithKeyFailover(integrationId, provider.name, call, { keys: pool })).response : await call(null);
    }
    catch (error) {
        if (error instanceof AiProviderError)
            throw error;
        throw new AiProviderError(`Não foi possível conectar a ${provider.name}: ${describeFetchError(error)}`);
    }
    if (res.status === 404)
        return { status: 404, ids: [] };
    if (res.status === 401 || res.status === 403)
        throw new AiProviderError(`${provider.name} recusou a API key (HTTP ${res.status})`);
    if (!res.ok)
        throw new AiProviderError(`${provider.name} respondeu HTTP ${res.status} em /models`);
    const body = (await res.json().catch(() => null));
    const ids = (body?.data ?? []).map((item) => item.id).filter((id) => typeof id === "string" && id.length > 0);
    return { status: res.status, ids };
}
/** Modelos do provedor: os do endpoint mais os manuais (o manual vence pelo rótulo). */
export async function listCustomModels(providerId, signal, key) {
    const provider = await getCustomProvider(customSlugOf(providerId));
    if (!provider)
        throw new AiProviderError("Provedor customizado não encontrado");
    const manual = new Map(provider.manualModels.map((model) => [model.id, model]));
    const { ids } = await fetchModels(provider, signal, key);
    const fromEndpoint = ids.filter((id) => !manual.has(id)).map((id) => ({ id, name: id, variants: [], group: null, contextWindow: null, free: false }));
    return [...provider.manualModels.map(manualModelDto), ...fromEndpoint].sort((a, b) => a.name.localeCompare(b.name));
}
/** Ids de reserva do usuário final por slug (a promise, para que chamadas simultâneas fiquem com um valor só). */
const fallbackEndUserIds = new Map();
/**
 * Id de reserva do usuário final do provedor (D2): um UUID gravado no cadastro na primeira vez (só quando ainda não
 * existe, então duas gravações simultâneas ficam com o mesmo) e relido. Estável entre sessões, reinícios e chaves;
 * muda só se o provedor for excluído e criado de novo.
 */
function providerFallbackEndUserId(slug) {
    const cached = fallbackEndUserIds.get(slug);
    if (cached)
        return cached;
    const pending = (async () => {
        await dbConnect();
        const model = iaModels().AiCustomProvider;
        await model.updateOne({ slug, fallbackEndUserId: { $exists: false } }, { $set: { fallbackEndUserId: randomUUID() } });
        const doc = await model.findOne({ slug }, { fallbackEndUserId: 1 }).lean();
        if (!doc?.fallbackEndUserId)
            throw new AiProviderError("Provedor customizado não encontrado: ele foi excluído?");
        return doc.fallbackEndUserId;
    })();
    fallbackEndUserIds.set(slug, pending);
    pending.catch(() => fallbackEndUserIds.delete(slug));
    return pending;
}
/**
 * Identificador do usuário final já em hash (SHA-256 em hex): o `endUser` da chamada, senão o gancho do app, senão o id
 * de reserva do provedor. Nenhum valor (cru ou hash) vai para log, auditoria, evento ou mensagem de erro.
 */
async function endUserIdentifier(provider, options) {
    let raw = options.endUser?.trim() || null;
    const hook = iaServerHooks().endUserId;
    if (!raw && hook) {
        try {
            raw = (await hook({ providerId: provider.providerId, origin: options.origin ?? null }))?.trim() || null;
        }
        catch (error) {
            log.warn({ slug: provider.slug, reason: error instanceof Error ? error.name : typeof error }, "[ai] provedor customizado: o gancho do usuário final falhou");
            throw new AiProviderError(`Não foi possível obter o identificador do usuário final de ${provider.name}.`);
        }
    }
    if (!raw)
        raw = await providerFallbackEndUserId(provider.slug);
    return createHash("sha256").update(raw).digest("hex");
}
/** Transformação do corpo das gerações; `undefined` (desligado e sem extras) = o cliente fica igual ao de antes. */
async function requestBodyTransform(provider, options) {
    if (!provider.endUserId.enabled && !provider.extraBody)
        return undefined;
    const identifier = provider.endUserId.enabled ? { field: provider.endUserId.field, value: await endUserIdentifier(provider, options) } : null;
    const extraBody = provider.extraBody;
    return (args) => mergeCustomRequestBody(args, { extraBody, identifier });
}
/** Erros que o próprio app provoca (cancelamento e prazo): mantêm a mensagem, que não vem do provedor. */
const LOCAL_ERROR_NAMES = new Set(["AbortError", "TimeoutError"]);
/** Só os cabeçalhos de espera (`retry-after`/`retry-after-ms`) com valor numérico, que as novas tentativas da AI SDK leem. */
function retryHeadersOnly(headers) {
    if (!headers)
        return undefined;
    const kept = Object.entries(headers).filter(([name, value]) => /^retry-after(-ms)?$/i.test(name) && /^\d+(\.\d+)?$/.test(value.trim()));
    return kept.length ? Object.fromEntries(kept) : undefined;
}
/**
 * Erro seguro de uma geração com corpo customizado. O `APICallError` do SDK guarda o corpo enviado
 * (`requestBodyValues`), a resposta bruta, os cabeçalhos, os dados e a causa, e o texto livre do provedor pode ecoar o
 * identificador ou qualquer extra (inclusive números); o `streamText` sem `onError` registra o erro inteiro. Por isso vira
 * um `APICallError` novo só com o status, o `isRetryable` e os cabeçalhos de espera numéricos, com uma mensagem local
 * ("<provedor> recusou a geração (HTTP <status>)."), sem corpo, resposta, dados nem causa. Os demais erros ficam com o
 * nome e uma mensagem local; cancelamento e prazo mantêm a mensagem deles.
 */
function sanitizeCustomError(error, providerName, APICallError) {
    if (APICallError.isInstance(error)) {
        return new APICallError({
            message: `${providerName} recusou a geração${error.statusCode ? ` (HTTP ${error.statusCode})` : ""}.`,
            url: error.url,
            requestBodyValues: {},
            statusCode: error.statusCode,
            responseHeaders: retryHeadersOnly(error.responseHeaders),
            isRetryable: error.isRetryable,
        });
    }
    if (error instanceof Error) {
        const safe = new Error(LOCAL_ERROR_NAMES.has(error.name) ? error.message : `Falha na geração de ${providerName} (${error.name}).`);
        safe.name = error.name;
        return safe;
    }
    return new Error(`Falha na geração de ${providerName}.`);
}
/** Aplica `sanitizeCustomError` na fronteira do modelo (geração, abertura do stream e erros no meio do stream). */
async function withSafeErrors(model, providerName) {
    if (typeof model === "string")
        return model;
    const { wrapLanguageModel, APICallError } = await import("ai");
    const sanitize = (error) => sanitizeCustomError(error, providerName, APICallError);
    return wrapLanguageModel({
        model: model,
        middleware: {
            specificationVersion: "v4",
            async wrapGenerate({ doGenerate }) {
                try {
                    const result = await doGenerate();
                    // O corpo enviado também volta no resultado (`request.body`): não segue adiante.
                    return { ...result, request: undefined };
                }
                catch (error) {
                    throw sanitize(error);
                }
            },
            async wrapStream({ doStream }) {
                let result;
                try {
                    result = await doStream();
                }
                catch (error) {
                    throw sanitize(error);
                }
                const stream = result.stream.pipeThrough(new TransformStream({
                    transform(chunk, controller) {
                        controller.enqueue(chunk.type === "error" ? { ...chunk, error: sanitize(chunk.error) } : chunk);
                    },
                }));
                return { ...result, request: undefined, stream };
            },
        },
    });
}
/**
 * Modelo da AI SDK (Chat Completions) com o rodízio das chaves em uso, ou sem autenticação. Com parâmetros extras ou o
 * identificador do usuário final ligados, o corpo de toda geração passa por `mergeCustomRequestBody` (OPE-251).
 */
export async function createCustomModel(providerId, modelId, options = {}) {
    const provider = await getCustomProvider(customSlugOf(providerId));
    if (!provider)
        throw new AiProviderError("Provedor customizado não encontrado: ele foi excluído?");
    const { createOpenAICompatible } = await import("@ai-sdk/openai-compatible");
    const transformRequestBody = await requestBodyTransform(provider, options);
    const body = transformRequestBody ? { transformRequestBody } : {};
    const safe = (model) => (transformRequestBody ? withSafeErrors(model, provider.name) : Promise.resolve(model));
    const pool = await getAiProviderKeyPool(provider.integrationId);
    if (pool.length === 0) {
        const client = createOpenAICompatible({ name: providerId, baseURL: provider.baseUrl, includeUsage: true, ...body });
        return { model: await safe(client.chatModel(modelId)), currentKeyId: () => null };
    }
    const keys = createKeyFailoverFetch({ order: pool, label: provider.name });
    const client = createOpenAICompatible({ name: providerId, baseURL: provider.baseUrl, apiKey: keys.initialApiKey, fetch: keys.fetch, includeUsage: true, ...body });
    return { model: await safe(client.chatModel(modelId)), currentKeyId: () => keys.current().id };
}
/** Custo de tabela pelo preço manual do modelo; `null` sem preço. */
export async function customProviderCostUsd(providerId, modelId, inputTokens, outputTokens) {
    const provider = await getCustomProvider(customSlugOf(providerId));
    return customModelCostUsd(provider?.manualModels.find((model) => model.id === modelId), inputTokens, outputTokens);
}
/** Níveis de raciocínio aceitos (a AI SDK repassa `reasoning_effort` quando o servidor suporta). */
export const CUSTOM_REASONING_LEVELS = AI_REASONING_LEVELS;
/** Teste de conexão: `GET /models` (404 aceita a lista manual) e a contagem de modelos. */
export const testCustomProvider = async ({ id, emit, signal }) => {
    const slug = customSlugOfIntegration(id);
    const provider = slug ? await getCustomProvider(slug) : null;
    if (!provider)
        fail("Provedor customizado não encontrado");
    const pool = await getAiProviderKeyPool(provider.integrationId);
    emit("info", pool.length ? `${pool.length} chave(s) em uso` : "Sem chave de API: as chamadas vão sem autenticação");
    emit("step", `GET ${provider.baseUrl}/models`);
    let result;
    try {
        result = await fetchModels(provider, stepSignal(signal, 20_000));
    }
    catch (error) {
        fail(error instanceof AiProviderError ? error.message : describeFetchError(error));
    }
    if (result.status === 404) {
        if (provider.manualModels.length === 0)
            fail("O servidor não publica /models (HTTP 404) e nenhum modelo foi cadastrado à mão: cadastre os ids dos modelos");
        emit("warn", `O servidor não publica /models (HTTP 404): valem os ${provider.manualModels.length} modelo(s) cadastrado(s) à mão`);
        return warnResult(`O servidor não publica /models: ${provider.manualModels.length} modelo(s) manual(is)`);
    }
    emit("success", `${result.ids.length} modelo(s) em /models`);
    const total = new Set([...result.ids, ...provider.manualModels.map((model) => model.id)]).size;
    if (total === 0)
        fail("Nenhum modelo disponível: o servidor não listou modelos e nenhum foi cadastrado à mão");
    return `${total} modelo(s) disponível(is)`;
};
/**
 * Mede o custo de cada passo pelo preço manual: lê o `usage` do `finish` (stream) ou da resposta
 * (generate) e acumula até `take()`, como o medidor do OpenCode Go.
 */
export async function meterCustomModel(model, model_) {
    if (!model_ || (model_.inputUsdPerM === undefined && model_.outputUsdPerM === undefined) || typeof model === "string")
        return { model, take: () => null };
    const { wrapLanguageModel } = await import("ai");
    let pending = null;
    const add = (usage) => {
        const cost = customModelCostUsd(model_, usage?.inputTokens?.total ?? null, usage?.outputTokens?.total ?? null);
        if (cost !== null)
            pending = (pending ?? 0) + cost;
    };
    const wrapped = wrapLanguageModel({
        model: model,
        middleware: {
            specificationVersion: "v4",
            async wrapGenerate({ doGenerate }) {
                const result = await doGenerate();
                add(result.usage);
                return result;
            },
            async wrapStream({ doStream }) {
                const result = await doStream();
                const stream = result.stream.pipeThrough(new TransformStream({
                    transform(chunk, controller) {
                        if (chunk.type === "finish")
                            add(chunk.usage);
                        controller.enqueue(chunk);
                    },
                }));
                return { ...result, stream };
            },
        },
    });
    return {
        model: wrapped,
        take: () => {
            if (pending === null)
                return null;
            const costUsd = pending;
            pending = null;
            return { costUsd, billing: null };
        },
    };
}
/** Modelo manual cadastrado (preço) de um provedor customizado. */
export async function customManualModel(providerId, modelId) {
    return (await getCustomProvider(customSlugOf(providerId)))?.manualModels.find((model) => model.id === modelId);
}
