import { MODEL_FAVORITE_ID_MAX, MODEL_FAVORITE_PROVIDERS } from '../chunk-3CNPIRS2.js';
import { addDays } from '../chunk-475AS5IC.js';
import { brasiliaDateKey } from '../chunk-H6DPI6MI.js';
import { supportsEmbeddingModels, listAiModels, listAiAgents, listAiSkills, AI_MODEL_KINDS, clearAiCatalogCache, listJevModels } from '../chunk-ZQOAUTSL.js';
export { configureIaServer } from '../chunk-BHMMLW4Y.js';
import { aiKeyBillingSchema } from '../chunk-OHJZYKOL.js';
import { usageQuerySchema, isUsageProviderId } from '../chunk-MEXIKKO3.js';
import '../chunk-BK6AW7DV.js';
import { AiConsumption } from '../chunk-AQ5TDHGU.js';
import { listAnthropicModels } from '../chunk-VVQ5U6RC.js';
import { commandCodeStatusMessage, verifyCommandCodeKey } from '../chunk-WUBUOI6L.js';
import { listDeepseekModels } from '../chunk-2CPSOOGL.js';
import { listGeminiModels } from '../chunk-S6UPDDWF.js';
import { listOpenaiModels } from '../chunk-HHSBAJ6B.js';
import { opencodeSessionStepCost, isOpencodeGoReasoningLevel, opencodeGoStatusMessage, addStepCost, verifyOpencodeGoKey } from '../chunk-GAMK5TCA.js';
import { isAiSdkReasoningLevel } from '../chunk-TLIEMDQT.js';
import '../chunk-BNFIYF3U.js';
import { getOpencodeInfo } from '../chunk-C5EDS4SF.js';
import { listCustomProviders, createCustomProvider, updateCustomProvider, deleteCustomProvider, customProviderDefinitions, testCustomProvider } from '../chunk-FSBQAUUY.js';
import { getAiProviderKeyPool } from '../chunk-GJFUJJ4L.js';
import { AiProviderError } from '../chunk-VIA2PAW3.js';
import { AI_HUB_ID, AI_SUBSCRIPTION_DAYS_JOB_ID, FX_PTAX_JOB_ID, COMMAND_CODE_USAGE_JOB_ID, OPENCODE_GO_USAGE_JOB_ID, AI_CONSUMPTION_UPDATED_EVENT } from '../chunk-HWXX4T6X.js';
import '../chunk-QZD57BDF.js';
import { createAiApiKeySchema, updateAiApiKeySchema, aiApiKeySelectionSchema } from '../chunk-D5XNNXQB.js';
import { aiAppName } from '../chunk-KLBU2D5H.js';
import { AI_CUSTOM_PROVIDER_KIND } from '../chunk-5CIDGMXU.js';
import { isCustomAiProviderId, isAiProviderId, isAiReasoningLevel, getAiProvider, AI_PROVIDERS } from '../chunk-L4LATXDH.js';
import { loggerFor, route, okResponse, parseBody, DomainError, validationErrorResponse, dbConnect, publishAppEvent } from '../chunk-NH4MSVIR.js';
import '../chunk-72BIQCVL.js';
import '../chunk-B6DM3TTL.js';
import '../chunk-PW23QMKS.js';
import { defineIntegrationServer, extendIntegrationServer } from '../chunk-BOC7MDQ3.js';
import { fail, warnResult, describeFetchError, stepSignal } from '../chunk-T6H7PMPJ.js';
import { getIntegration, isIntegrationConfigured } from '../chunk-6UWZWFFF.js';
import '../chunk-FNJARSFE.js';
import '../chunk-3XECGDTX.js';
import { requireDefinition } from '../chunk-TKNWVJ6Q.js';
import '../chunk-LY27AQUQ.js';
import '../chunk-W2OY6UOL.js';
import '../chunk-572SWGSS.js';
import { z } from 'zod';
import { randomUUID } from 'crypto';

// src/integrations/ia/features/ai/jev-usage.ts
var jevUsageQuerySchema = usageQuerySchema;
var modelFavoriteSchema = z.object({
  provider: z.custom((value) => typeof value === "string" && (MODEL_FAVORITE_PROVIDERS.includes(value) || isCustomAiProviderId(value)), { message: "Provedor inv\xE1lido" }),
  model: z.string().trim().min(1, "Informe o modelo").max(MODEL_FAVORITE_ID_MAX, `At\xE9 ${MODEL_FAVORITE_ID_MAX} caracteres`)
});

// src/integrations/ia/features/ai/opencode-usage.ts
var opencodeUsageQuerySchema = usageQuerySchema;

// src/integrations/ia/features/ai/server/testers.ts
function failFrom(error) {
  fail(error instanceof AiProviderError ? error.message : describeFetchError(error));
}
var KEY_CHECKS = {
  gemini: listGeminiModels,
  anthropic: listAnthropicModels,
  openai: listOpenaiModels,
  deepseek: listDeepseekModels,
  jev: listJevModels,
  "opencode-go": verifyOpencodeGoKey,
  "command-code": verifyCommandCodeKey
};
async function checkEachKey(provider2, emit, signal) {
  const pool = await getAiProviderKeyPool(getAiProvider(provider2).integrationId);
  if (pool.length < 2) return null;
  const failures = [];
  for (const key of pool) {
    emit("step", `Conferindo a chave \u201C${key.name}\u201D`);
    try {
      if (isCustomAiProviderId(provider2)) {
        const { listCustomModels } = await import('../server-C4PHSDKH.js');
        await listCustomModels(provider2, stepSignal(signal, 2e4), key);
      } else {
        await KEY_CHECKS[provider2](stepSignal(signal, 2e4), key);
      }
      emit("success", `Chave \u201C${key.name}\u201D aceita`);
    } catch (error) {
      const message = error instanceof AiProviderError ? error.message : describeFetchError(error);
      failures.push(`\u201C${key.name}\u201D (${message})`);
      emit("error", `Chave \u201C${key.name}\u201D: ${message}`);
    }
  }
  if (failures.length === 0) return null;
  return `${pool.length - failures.length} de ${pool.length} chaves aceitas; falhou: ${failures.join(", ")}`;
}
var testOpencode = async ({ emit, signal }) => {
  const resolved = await getIntegration("ai_opencode");
  if (!resolved.values.baseUrl) fail("Sem URL do servidor: informe o endere\xE7o do opencode serve");
  if (!resolved.values.password) emit("warn", "Sem senha: o opencode serve 2.x exige autentica\xE7\xE3o Basic em todas as rotas");
  clearAiCatalogCache();
  emit("step", `GET ${resolved.values.baseUrl}/api/info`);
  const info = await getOpencodeInfo(stepSignal(signal, 15e3)).catch(failFrom);
  emit("success", `OpenCode ${info.version}`);
  emit("step", "GET /api/model");
  const models = await listAiModels("opencode", { fresh: true, signal: stepSignal(signal, 2e4) }).catch(failFrom);
  const providers = new Set(models.map((model) => model.group)).size;
  emit(models.length ? "success" : "warn", `${models.length} modelo(s) de ${providers} provedor(es)`);
  emit("step", "GET /api/agent");
  const agents = await listAiAgents({ fresh: true, signal: stepSignal(signal, 15e3) }).catch(failFrom);
  emit("info", `Agentes: ${agents.map((agent) => agent.id).join(", ") || "nenhum"}`);
  if (!models.length) return warnResult("Conectado, mas sem modelos habilitados: conecte um provedor no OpenCode");
  return `OpenCode ${info.version} com ${models.length} modelo(s)`;
};
var testGemini = async ({ emit, signal }) => {
  const resolved = await getIntegration("ai_gemini");
  if (!resolved.values.apiKey) fail("Sem chave de API ativa: cadastre e ative uma chave do Google AI Studio em Chaves de API");
  clearAiCatalogCache();
  emit("step", "GET /v1beta/models");
  const models = await listAiModels("gemini", { fresh: true, signal: stepSignal(signal, 2e4) }).catch(failFrom);
  emit(models.length ? "success" : "warn", `${models.length} modelo(s) de texto dispon\xEDvel(is)`);
  const keyWarning = await checkEachKey("gemini", emit, signal);
  if (keyWarning) return warnResult(keyWarning);
  if (!models.length) return warnResult("API key v\xE1lida, mas nenhum modelo de texto dispon\xEDvel");
  return `API key v\xE1lida; ${models.length} modelo(s)`;
};
var API_KEY_INTEGRATIONS = { anthropic: "ai_anthropic", openai: "ai_openai", deepseek: "ai_deepseek" };
function apiKeyModelsTester(providerId, keyHint, endpoint) {
  return async ({ emit, signal }) => {
    const resolved = await getIntegration(API_KEY_INTEGRATIONS[providerId]);
    if (!resolved.values.apiKey) fail(`Sem chave de API ativa: cadastre e ative uma chave ${keyHint} em Chaves de API`);
    clearAiCatalogCache();
    emit("step", `GET ${endpoint}`);
    const models = await listAiModels(providerId, { fresh: true, signal: stepSignal(signal, 2e4) }).catch(failFrom);
    emit(models.length ? "success" : "warn", `${models.length} modelo(s) de texto dispon\xEDvel(is)`);
    const keyWarning = await checkEachKey(providerId, emit, signal);
    if (keyWarning) return warnResult(keyWarning);
    if (!models.length) return warnResult("API key v\xE1lida, mas nenhum modelo de texto dispon\xEDvel");
    return `API key v\xE1lida; ${models.length} modelo(s)`;
  };
}
var testAnthropic = apiKeyModelsTester("anthropic", "do Claude Console", "/v1/models");
var testOpenai = apiKeyModelsTester("openai", "da plataforma OpenAI", "/v1/models");
var testDeepseek = apiKeyModelsTester("deepseek", "da plataforma DeepSeek", "/models");
var testOpencodeGo = async ({ emit, signal }) => {
  const resolved = await getIntegration("ai_opencode_go");
  if (!resolved.values.apiKey) fail("Sem chave de API ativa: cadastre e ative uma chave oc_sk_\u2026 do OpenCode Go em Chaves de API");
  clearAiCatalogCache();
  emit("step", "GET /openai/v1/models");
  const models = await listAiModels("opencode-go", { fresh: true, signal: stepSignal(signal, 2e4) }).catch(failFrom);
  emit(models.length ? "success" : "warn", `${models.length} modelo(s) dispon\xEDvel(is) no Go`);
  emit("step", "POST /openai/v1/chat/completions (confer\xEAncia da chave, sem gerar)");
  await verifyOpencodeGoKey(stepSignal(signal, 2e4)).catch(failFrom);
  emit("success", "Chave aceita pelo OpenCode Go");
  const keyWarning = await checkEachKey("opencode-go", emit, signal);
  if (keyWarning) return warnResult(keyWarning);
  if (!models.length) return warnResult("Chave aceita, mas o Go n\xE3o listou modelos");
  return `Chave aceita; ${models.length} modelo(s)`;
};
var testCommandCode = async ({ emit, signal }) => {
  const resolved = await getIntegration("ai_command_code");
  if (!resolved.values.apiKey) fail("Sem chave de API ativa: cadastre e ative uma chave do Studio do Command Code em Chaves de API");
  clearAiCatalogCache();
  emit("step", "GET /provider/v1/models");
  const models = await listAiModels("command-code", { fresh: true, signal: stepSignal(signal, 2e4) }).catch(failFrom);
  emit(models.length ? "success" : "warn", `${models.length} modelo(s) dispon\xEDvel(is) no Command Code`);
  emit("step", "POST /provider/v1/chat/completions (confer\xEAncia da chave, sem gerar)");
  await verifyCommandCodeKey(stepSignal(signal, 2e4)).catch(failFrom);
  emit("success", "Chave aceita pelo Command Code");
  const keyWarning = await checkEachKey("command-code", emit, signal);
  if (keyWarning) return warnResult(keyWarning);
  if (!models.length) return warnResult("Chave aceita, mas o Command Code n\xE3o listou modelos");
  return `Chave aceita; ${models.length} modelo(s)`;
};
var testJev = async ({ emit, signal }) => {
  const resolved = await getIntegration("ai_jev");
  if (!resolved.values.apiKey) fail("Sem chave de API ativa: cadastre e ative uma chave da TypeSafe em Chaves de API");
  clearAiCatalogCache();
  emit("step", "GET /v1/models");
  const models = await listAiModels("jev", { fresh: true, signal: stepSignal(signal, 2e4) }).catch(failFrom);
  emit(models.length ? "success" : "warn", `${models.length} modelo(s) dispon\xEDvel(is)`);
  const keyWarning = await checkEachKey("jev", emit, signal);
  if (keyWarning) return warnResult(keyWarning);
  if (!models.length) return warnResult("API key v\xE1lida, mas nenhum modelo dispon\xEDvel");
  return `API key v\xE1lida; ${models.length} modelo(s)`;
};
var testAiHub = async ({ emit, signal }) => {
  const { runIntegrationTest } = await import('../test-runner-RP6FCWCT.js');
  let configured = 0;
  let connected = 0;
  for (const provider2 of AI_PROVIDERS) {
    const resolved = await getIntegration(provider2.integrationId);
    if (!isIntegrationConfigured(await requireDefinition(provider2.integrationId), resolved)) {
      emit("info", `${provider2.name}: n\xE3o configurado`);
      continue;
    }
    configured++;
    emit("step", `Testando ${provider2.name}`);
    const result = await runIntegrationTest(provider2.integrationId, {
      source: "manual",
      signal,
      emit: (level, message) => emit(level, `  ${provider2.name}: ${message}`)
    });
    if (result.ok) connected++;
    emit(result.ok ? "success" : "error", `${provider2.name}: ${result.message}`);
  }
  if (configured === 0) fail("Nenhum provedor configurado: configure ao menos um provedor na aba Provedores");
  if (connected === 0) fail("Nenhum provedor de IA conectado");
  if (connected < configured) return warnResult(`${connected} de ${configured} provedor(es) conectado(s)`);
  return `${connected} provedor(es) de IA conectado(s)`;
};

// src/integrations/ia/features/ai-billing/server/testers.ts
var testFxPtax = async ({ emit, signal }) => {
  const { fetchPtaxPeriod } = await import('../fx-B34ZIWG5.js');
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
  const { loadModelsDevCatalog } = await import('../server-YIERSMQZ.js');
  emit("step", "Lendo o cat\xE1logo de pre\xE7os do models.dev");
  const copy = await loadModelsDevCatalog(signal, { fresh: true }).catch((error) => fail(`N\xE3o foi poss\xEDvel ler o models.dev: ${describeFetchError(error)}`));
  if (!copy) fail("O models.dev n\xE3o respondeu e n\xE3o h\xE1 c\xF3pia anterior do cat\xE1logo");
  const counts = Object.entries(copy.data).map(([provider2, models]) => `${provider2}: ${Object.keys(models ?? {}).length}`);
  emit("success", `Modelos com pre\xE7o \u2014 ${counts.join(" \xB7 ")}`);
  const ageMs = Date.now() - Date.parse(copy.at);
  if (ageMs > 6e4) fail(`O models.dev n\xE3o respondeu agora; vale a c\xF3pia de ${copy.at}`);
  return `Cat\xE1logo de pre\xE7os dispon\xEDvel (${counts.join(", ")})`;
};

// src/integrations/ia/ai/consumption.ts
async function recordAiConsumption(input) {
  try {
    await dbConnect();
    const result = await AiConsumption.updateOne(
      { dedupKey: input.dedupKey },
      {
        $setOnInsert: {
          provider: input.provider,
          origin: input.origin,
          subject: input.subject ?? null,
          model: input.model,
          inputTokens: input.inputTokens,
          outputTokens: input.outputTokens,
          totalTokens: input.totalTokens,
          costUsd: input.costUsd,
          apiKeyId: input.apiKeyId ?? null,
          billing: input.billing ?? null,
          ...input.tokenDetails ? { tokenDetails: input.tokenDetails } : {},
          ...input.listCost ? { listCost: input.listCost } : {},
          createdAt: /* @__PURE__ */ new Date()
        }
      },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      await publishAppEvent(AI_CONSUMPTION_UPDATED_EVENT, { provider: input.provider, origin: input.origin });
    }
  } catch (error) {
    loggerFor({ module: "ai", feature: "consumption" }).warn({ err: error }, "Falha ao registrar consumo de IA");
  }
}

// src/integrations/ia/ai/pricing/usage.ts
var num = (value) => typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : null;
function tokensFromUsage(usage) {
  return {
    input: num(usage?.inputTokens),
    noCache: num(usage?.inputTokenDetails?.noCacheTokens),
    cacheRead: num(usage?.inputTokenDetails?.cacheReadTokens),
    cacheWrite: num(usage?.inputTokenDetails?.cacheWriteTokens),
    output: num(usage?.outputTokens),
    reasoning: num(usage?.outputTokenDetails?.reasoningTokens)
  };
}
function tokenDetailsOf(tokens) {
  return { noCache: tokens.noCache, cacheRead: tokens.cacheRead, cacheWrite: tokens.cacheWrite, output: tokens.output, reasoning: tokens.reasoning };
}

// src/integrations/ia/ai/stream.ts
var log = loggerFor({ module: "ai" });
var noDispose = async () => {
};
var noCost = () => null;
var DIRECT_PROVIDERS = {
  anthropic: async () => (await import('../anthropic-5A7FPEZ2.js')).createAnthropicProvider(),
  openai: async () => (await import('../openai-R7QO47ZA.js')).createOpenaiProvider(),
  deepseek: async () => (await import('../deepseek-64AXDB6Q.js')).createDeepseekProvider()
};
async function prepareModel(request) {
  if (request.provider === "opencode") {
    const { createOpencodeProvider } = await import('../opencode-OLHGOJBW.js');
    const { provider: provider3, directory } = await createOpencodeProvider();
    const model = provider3(request.model, {
      agent: request.agent || void 0,
      variant: request.variant || void 0,
      sessionTitle: request.title ?? aiAppName(),
      location: directory ? { directory } : void 0,
      createNewSession: true,
      // Formulários (pergunta do agente) não têm quem responda: cancela e encerra o turno.
      formPolicy: "cancel",
      logger: false
    });
    return { model, apiKeyId: null, takeStepCost: opencodeSessionStepCost, dispose: () => provider3.dispose() };
  }
  if (request.provider === "gemini") {
    const { createGeminiProvider } = await import('../gemini-XXNYCQMP.js');
    const { provider: google, currentKeyId: currentKeyId2 } = await createGeminiProvider();
    return {
      model: google(request.model),
      get apiKeyId() {
        return currentKeyId2();
      },
      providerOptions: request.variant ? { google: { thinkingConfig: { thinkingLevel: request.variant, includeThoughts: false } } } : void 0,
      takeStepCost: noCost,
      dispose: noDispose
    };
  }
  if (request.provider === "opencode-go") {
    const { createOpencodeGoModel } = await import('../opencode-go-3XJCKW5J.js');
    const { model, meter, currentKeyId: currentKeyId2 } = await createOpencodeGoModel(request.model, { session: request.session, signal: request.signal });
    return {
      model,
      get apiKeyId() {
        return currentKeyId2();
      },
      // O esforço vem da lista do próprio modelo (inclui `none` e `max`); a AI SDK traduz para cada API.
      reasoning: request.variant && isOpencodeGoReasoningLevel(request.variant) ? request.variant : void 0,
      takeStepCost: () => meter.take(),
      dispose: noDispose
    };
  }
  if (request.provider === "command-code") {
    const { createCommandCodeModel } = await import('../command-code-UDHXZOL7.js');
    const { model, currentKeyId: currentKeyId2 } = await createCommandCodeModel(request.model, { signal: request.signal });
    return {
      model,
      get apiKeyId() {
        return currentKeyId2();
      },
      // Esforços da lista do próprio modelo (catálogo); as respostas não informam custo.
      reasoning: request.variant && isAiSdkReasoningLevel(request.variant) ? request.variant : void 0,
      takeStepCost: noCost,
      dispose: noDispose
    };
  }
  if (request.provider === "jev") throw new AiProviderError("O JEV decide de forma estruturada e n\xE3o gera texto");
  if (isCustomAiProviderId(request.provider)) {
    const { createCustomModel, customManualModel, meterCustomModel } = await import('../server-C4PHSDKH.js');
    const { model, currentKeyId: currentKeyId2 } = await createCustomModel(request.provider, request.model);
    const metered = await meterCustomModel(model, await customManualModel(request.provider, request.model));
    return {
      model: metered.model,
      get apiKeyId() {
        return currentKeyId2();
      },
      reasoning: request.variant && isAiReasoningLevel(request.variant) ? request.variant : void 0,
      takeStepCost: () => metered.take(),
      dispose: noDispose
    };
  }
  const { provider: provider2, currentKeyId } = await DIRECT_PROVIDERS[request.provider]();
  return {
    model: provider2(request.model),
    get apiKeyId() {
      return currentKeyId();
    },
    reasoning: request.variant && isAiReasoningLevel(request.variant) ? request.variant : void 0,
    takeStepCost: noCost,
    dispose: noDispose
  };
}
function samplingOptions(request) {
  if (!getAiProvider(request.provider).supportsSampling) return {};
  const skipTemperature = request.provider === "anthropic" && Boolean(request.variant);
  return {
    ...request.temperature != null && !skipTemperature ? { temperature: request.temperature } : {},
    ...request.maxOutputTokens != null ? { maxOutputTokens: request.maxOutputTokens } : {}
  };
}
function numberOrNull(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function statusCodeOf(error) {
  const status = error?.statusCode;
  return typeof status === "number" ? status : null;
}
function describeAiError(error, provider2, model) {
  if (error instanceof AiProviderError) return error.message;
  if (provider2 === "opencode-go") {
    const status = statusCodeOf(error);
    const known = status === null ? null : opencodeGoStatusMessage(status, model);
    if (known) return known;
  }
  if (provider2 === "command-code") {
    const status = statusCodeOf(error);
    const body = error?.responseBody;
    const known = status === null ? null : commandCodeStatusMessage(status, { upgradeRequired: typeof body === "string" && /upgrade_required/i.test(body) });
    if (known) return known;
  }
  const message = error instanceof Error ? error.message : String(error);
  if (/401|unauthori[sz]ed|api key/i.test(message)) return `Credencial recusada pelo provedor: ${message}`;
  if (/ECONNREFUSED|fetch failed|ENOTFOUND/i.test(message)) return `Provedor inacess\xEDvel: ${message}`;
  return message || "Falha desconhecida do provedor de IA";
}
async function* streamAi(request) {
  const startedAt = Date.now();
  const consumptionKey = request.consumption ? `stream:${randomUUID()}` : null;
  let prepared;
  try {
    prepared = await prepareModel(request);
  } catch (error) {
    yield { type: "error", message: describeAiError(error, request.provider, request.model) };
    return;
  }
  let reasoningAnnounced = false;
  let failed = false;
  let cost = null;
  let stepError = null;
  try {
    const { streamText } = await import('ai');
    const result = streamText({
      model: prepared.model,
      instructions: request.instructions,
      prompt: request.prompt,
      abortSignal: request.signal,
      providerOptions: prepared.providerOptions,
      ...prepared.reasoning ? { reasoning: prepared.reasoning } : {},
      ...samplingOptions(request)
    });
    for await (const part of result.fullStream) {
      switch (part.type) {
        case "text-delta":
          if (part.text) yield { type: "delta", text: part.text };
          break;
        case "reasoning-delta":
          if (!reasoningAnnounced) {
            reasoningAnnounced = true;
            yield { type: "reasoning" };
          }
          break;
        case "tool-call":
          yield { type: "tool", id: part.toolCallId, name: part.toolName, state: "running" };
          break;
        case "tool-result":
          yield { type: "tool", id: part.toolCallId, name: part.toolName, state: "done" };
          break;
        case "tool-error":
          yield { type: "tool", id: part.toolCallId, name: part.toolName, state: "error" };
          break;
        case "tool-approval-request":
          yield { type: "notice", message: "O agente pediu aprova\xE7\xE3o para usar uma ferramenta; aprova\xE7\xF5es n\xE3o s\xE3o suportadas aqui. Ajuste as permiss\xF5es do agente no OpenCode." };
          break;
        case "finish-step": {
          const meta = part.providerMetadata?.opencode;
          cost = addStepCost(cost, prepared.takeStepCost(part.providerMetadata));
          if (typeof meta?.error?.message === "string") stepError = meta.error.message;
          break;
        }
        case "error":
          failed = true;
          yield { type: "error", message: describeAiError(part.error, request.provider, request.model) };
          break;
        case "abort":
          failed = true;
          break;
        case "finish":
          if (!failed && part.finishReason === "error") {
            failed = true;
            yield { type: "error", message: describeAiError(new Error(stepError ?? "O modelo terminou com erro")) };
          } else if (!failed) {
            const usage = {
              inputTokens: numberOrNull(part.totalUsage.inputTokens),
              outputTokens: numberOrNull(part.totalUsage.outputTokens),
              totalTokens: numberOrNull(part.totalUsage.totalTokens),
              costUsd: cost?.costUsd ?? null
            };
            if (consumptionKey && request.consumption) {
              await recordAiConsumption({
                dedupKey: consumptionKey,
                provider: request.provider,
                origin: request.consumption.origin,
                subject: request.consumption.subject ?? null,
                model: request.model,
                ...usage,
                apiKeyId: prepared.apiKeyId,
                billing: cost?.billing ?? null,
                tokenDetails: tokenDetailsOf(tokensFromUsage(part.totalUsage))
              });
            }
            yield {
              type: "done",
              finishReason: part.finishReason,
              durationMs: Date.now() - startedAt,
              usage
            };
          }
          break;
      }
    }
  } catch (error) {
    if (!request.signal?.aborted) {
      log.warn({ provider: request.provider, model: request.model, err: error instanceof Error ? error.message : error }, "[ai] falha na gera\xE7\xE3o");
      yield { type: "error", message: describeAiError(error, request.provider, request.model) };
    }
  } finally {
    await prepared.dispose().catch(() => void 0);
  }
}

// src/integrations/ia/server.ts
var AI = "ai";
var searchParams = (request) => Object.fromEntries(new URL(request.url).searchParams);
var isKind = (value) => AI_MODEL_KINDS.includes(value);
function asDomain(error) {
  if (error instanceof AiProviderError) throw new DomainError(502, error.message, "AI_PROVIDER_ERROR");
  throw error;
}
async function keys() {
  return import('../api-keys-BBBDT2EK.js');
}
var keyRoutes = [
  route("GET", "providers/:provider/keys", async ({ params }) => {
    const service = await keys();
    return okResponse(await service.listAiApiKeys(service.keyRingProvider(params.provider)));
  }, { mount: AI }),
  route("POST", "providers/:provider/keys", async ({ params, request, actor }) => {
    const service = await keys();
    const provider2 = service.keyRingProvider(params.provider);
    const body = await parseBody(request, createAiApiKeySchema);
    if (!body.ok) return body.response;
    return okResponse(await service.createAiApiKey(provider2, body.data, actor.id));
  }, { mount: AI }),
  route("PATCH", "providers/:provider/keys/:keyId", async ({ params, request, actor }) => {
    const service = await keys();
    const provider2 = service.keyRingProvider(params.provider);
    const body = await parseBody(request, updateAiApiKeySchema);
    if (!body.ok) return body.response;
    return okResponse(await service.updateAiApiKey(provider2, params.keyId, body.data, actor.id));
  }, { mount: AI }),
  route("DELETE", "providers/:provider/keys/:keyId", async ({ params, actor }) => {
    const service = await keys();
    return okResponse(await service.removeAiApiKey(service.keyRingProvider(params.provider), params.keyId, actor.id));
  }, { mount: AI }),
  route("PATCH", "providers/:provider/keys/:keyId/billing", async ({ params, request, actor }) => {
    const service = await keys();
    const provider2 = service.keyRingProvider(params.provider);
    const body = await parseBody(request, aiKeyBillingSchema);
    if (!body.ok) return body.response;
    return okResponse(await service.updateAiKeyBilling(provider2, params.keyId, body.data, actor.id));
  }, { mount: AI }),
  route("POST", "providers/:provider/keys/:keyId/primary", async ({ params, actor }) => {
    const service = await keys();
    return okResponse(await service.makePrimaryAiApiKey(service.keyRingProvider(params.provider), params.keyId, actor.id));
  }, { mount: AI }),
  route("PATCH", "providers/:provider/keys/:keyId/selection", async ({ params, request, actor }) => {
    const service = await keys();
    const provider2 = service.keyRingProvider(params.provider);
    const body = await parseBody(request, aiApiKeySelectionSchema);
    if (!body.ok) return body.response;
    return okResponse(await service.setAiApiKeySelected(provider2, params.keyId, body.data, actor.id));
  }, { mount: AI })
];
var catalogRoutes = [
  /** Modelos do provedor (`?refresh=1` ignora o cache; `?kind=embedding` só no Gemini e na OpenAI). */
  route("GET", "providers/:provider/models", async ({ params, request }) => {
    const provider2 = params.provider;
    if (!isAiProviderId(provider2)) throw new DomainError(404, "Provedor de IA n\xE3o encontrado", "AI_PROVIDER_NOT_FOUND");
    const query = new URL(request.url).searchParams;
    const kind = query.get("kind") ?? "chat";
    if (!isKind(kind)) throw new DomainError(422, "Tipo de modelo inv\xE1lido (use chat ou embedding)", "AI_MODEL_KIND_INVALID");
    if (kind === "embedding" && !supportsEmbeddingModels(provider2)) throw new DomainError(422, "Este provedor n\xE3o lista modelos de embedding", "AI_EMBEDDING_UNSUPPORTED");
    try {
      return okResponse(await listAiModels(provider2, { fresh: query.get("refresh") === "1", signal: request.signal, kind }));
    } catch (error) {
      return asDomain(error);
    }
  }, { mount: AI }),
  route("GET", "agents", async ({ request }) => {
    try {
      return okResponse(await listAiAgents({ fresh: new URL(request.url).searchParams.get("refresh") === "1", signal: request.signal }));
    } catch (error) {
      return asDomain(error);
    }
  }, { mount: AI }),
  route("GET", "skills", async ({ request }) => {
    try {
      return okResponse(await listAiSkills({ fresh: new URL(request.url).searchParams.get("refresh") === "1", signal: request.signal }));
    } catch (error) {
      return asDomain(error);
    }
  }, { mount: AI })
];
var usageRoutes = [
  route("GET", "providers/jev/usage", async ({ request }) => {
    const parsed = jevUsageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { getJevUsage } = await import('../jev-usage-UT66ZS7N.js');
    return okResponse(await getJevUsage(parsed.data));
  }, { mount: AI }),
  route("GET", "providers/opencode/usage", async ({ request }) => {
    const parsed = opencodeUsageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { getOpencodeUsage } = await import('../opencode-usage-CEYCSMEA.js');
    return okResponse(await getOpencodeUsage(parsed.data));
  }, { mount: AI }),
  /** Consumo medido dos provedores diretos (e dos customizados) por recurso, com `from`/`to` ISO opcionais. */
  route("GET", "providers/:provider/usage", async ({ params, request }) => {
    if (!isUsageProviderId(params.provider)) throw new DomainError(404, "Este provedor n\xE3o tem painel de consumo por esta rota", "AI_PROVIDER_NOT_FOUND");
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { getProviderUsage } = await import('../provider-usage-UH5CJSJG.js');
    return okResponse(await getProviderUsage(params.provider, parsed.data));
  }, { mount: AI }),
  route("GET", "quota/go", async ({ request }) => {
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { getOpencodeGoUsage } = await import('../go-usage-A2OADPCV.js');
    return okResponse(await getOpencodeGoUsage(parsed.data));
  }, { mount: "opencode" }),
  route("POST", "quota/go/refresh", async ({ request }) => {
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { refreshOpencodeGoUsage } = await import('../go-usage-A2OADPCV.js');
    return okResponse(await refreshOpencodeGoUsage(parsed.data));
  }, { mount: "opencode" }),
  route("GET", "usage", async ({ request }) => {
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { getCommandCodeUsage } = await import('../usage-AHYHH43E.js');
    return okResponse(await getCommandCodeUsage(parsed.data));
  }, { mount: "command-code" }),
  route("POST", "usage/refresh", async ({ request }) => {
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { refreshCommandCodeUsage } = await import('../usage-AHYHH43E.js');
    return okResponse(await refreshCommandCodeUsage(parsed.data));
  }, { mount: "command-code" })
];
var favoriteRoutes = [
  route("GET", "model-favorites", async ({ actor }) => {
    const { listModelFavorites } = await import('../service-FNJZ44PR.js');
    return okResponse(await listModelFavorites(actor.id));
  }, { mount: AI }),
  route("POST", "model-favorites", async ({ request, actor }) => {
    const body = await parseBody(request, modelFavoriteSchema);
    if (!body.ok) return body.response;
    const { addModelFavorite } = await import('../service-FNJZ44PR.js');
    return okResponse(await addModelFavorite(body.data, actor.id));
  }, { mount: AI }),
  route("DELETE", "model-favorites", async ({ request, actor }) => {
    const body = await parseBody(request, modelFavoriteSchema);
    if (!body.ok) return body.response;
    const { removeModelFavorite } = await import('../service-FNJZ44PR.js');
    return okResponse(await removeModelFavorite(body.data, actor.id));
  }, { mount: AI })
];
var slugParam = z.string().regex(/^[a-z0-9-]{1,40}$/);
var customRoutes = [
  route("GET", "custom-providers", async () => okResponse(await listCustomProviders()), { mount: AI }),
  route("POST", "custom-providers", async ({ request, actor }) => okResponse(await createCustomProvider(await request.json().catch(() => null), actor.id), { status: 201 }), { mount: AI }),
  route("PATCH", "custom-providers/:slug", async ({ params, request, actor }) => {
    if (!slugParam.safeParse(params.slug).success) throw new DomainError(404, "Provedor customizado n\xE3o encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND");
    return okResponse(await updateCustomProvider(params.slug, await request.json().catch(() => null), actor.id));
  }, { mount: AI }),
  route("DELETE", "custom-providers/:slug", async ({ params, actor }) => {
    if (!slugParam.safeParse(params.slug).success) throw new DomainError(404, "Provedor customizado n\xE3o encontrado", "AI_CUSTOM_PROVIDER_NOT_FOUND");
    await deleteCustomProvider(params.slug, actor.id);
    return okResponse({ slug: params.slug });
  }, { mount: AI })
];
var AI_ROUTES = [...keyRoutes, ...catalogRoutes, ...usageRoutes, ...favoriteRoutes, ...customRoutes];
var provider = (id, tester, options) => {
  const base = defineIntegrationServer({ id, tester });
  const extension = options.providers?.[id];
  return extension ? extendIntegrationServer(base, extension) : base;
};
function aiServerAdapters(options = {}) {
  const hub = defineIntegrationServer({
    id: AI_HUB_ID,
    tester: testAiHub,
    routes: AI_ROUTES,
    dynamicChildren: customProviderDefinitions,
    jobs: {
      [OPENCODE_GO_USAGE_JOB_ID]: async () => (await import('../go-usage-A2OADPCV.js')).runOpencodeGoUsageRefresh(),
      [COMMAND_CODE_USAGE_JOB_ID]: async () => (await import('../usage-AHYHH43E.js')).runCommandCodeUsageRefresh(),
      [FX_PTAX_JOB_ID]: async () => (await import('../fx-B34ZIWG5.js')).runFxPtaxRoutine(),
      [AI_SUBSCRIPTION_DAYS_JOB_ID]: async () => (await import('../subscription-days-4VVLDXOO.js')).runSubscriptionDaysRoutine()
    }
  });
  return [
    options.hub ? extendIntegrationServer(hub, options.hub) : hub,
    provider("ai_opencode", testOpencode, options),
    provider("ai_gemini", testGemini, options),
    provider("ai_anthropic", testAnthropic, options),
    provider("ai_openai", testOpenai, options),
    provider("ai_deepseek", testDeepseek, options),
    provider("ai_opencode_go", testOpencodeGo, options),
    provider("ai_command_code", testCommandCode, options),
    provider("ai_jev", testJev, options),
    defineIntegrationServer({ kind: AI_CUSTOM_PROVIDER_KIND, tester: testCustomProvider })
  ];
}
function aiCostServerAdapters() {
  return [defineIntegrationServer({ id: "fx_ptax", tester: testFxPtax }), defineIntegrationServer({ id: "models_dev", tester: testModelsDev })];
}

export { AI_ROUTES, aiCostServerAdapters, aiServerAdapters, describeAiError, prepareModel, samplingOptions, streamAi };
