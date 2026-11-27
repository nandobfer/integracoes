import { tokenDetailsOf, tokensFromUsage } from './chunk-2SULBJRX.js';
import { recordAiConsumption } from './chunk-ZO63SYUW.js';
import { opencodeSessionStepCost, addStepCost } from './chunk-O7Q55WPS.js';
import { isOpencodeGoReasoningLevel } from './chunk-YVYEI4CN.js';
import { opencodeGoStatusMessage } from './chunk-XI3JD5BZ.js';
import { commandCodeStatusMessage } from './chunk-HYSYY2EW.js';
import { isAiSdkReasoningLevel } from './chunk-34WHWZB3.js';
import { AiProviderError } from './chunk-FH4HXNFN.js';
import { aiAppName } from './chunk-YQHT55KH.js';
import { isCustomAiProviderId, isAiReasoningLevel, getAiProvider } from './chunk-JUPN2MWD.js';
import { loggerFor } from './chunk-2LBP6FIX.js';
import { randomUUID } from 'crypto';

var log = loggerFor({ module: "ai" });
var noDispose = async () => {
};
var noCost = () => null;
var DIRECT_PROVIDERS = {
  anthropic: async () => (await import('./modules/integrations/ia/ai/anthropic.js')).createAnthropicProvider(),
  openai: async () => (await import('./modules/integrations/ia/ai/openai.js')).createOpenaiProvider(),
  deepseek: async () => (await import('./modules/integrations/ia/ai/deepseek.js')).createDeepseekProvider()
};
async function prepareModel(request) {
  if (request.provider === "opencode") {
    const { createOpencodeProvider } = await import('./modules/integrations/ia/ai/opencode.js');
    const { provider: provider2, directory } = await createOpencodeProvider();
    const model = provider2(request.model, {
      agent: request.agent || void 0,
      variant: request.variant || void 0,
      sessionTitle: request.title ?? aiAppName(),
      location: directory ? { directory } : void 0,
      createNewSession: true,
      // Formulários (pergunta do agente) não têm quem responda: cancela e encerra o turno.
      formPolicy: "cancel",
      logger: false
    });
    return { model, apiKeyId: null, takeStepCost: opencodeSessionStepCost, dispose: () => provider2.dispose() };
  }
  if (request.provider === "gemini") {
    const { createGeminiProvider } = await import('./modules/integrations/ia/ai/gemini.js');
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
    const { createOpencodeGoModel } = await import('./modules/integrations/ia/ai/opencode-go.js');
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
    const { createCommandCodeModel } = await import('./modules/integrations/ia/ai/command-code.js');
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
    const { createCustomModel, customManualModel, meterCustomModel } = await import('./modules/integrations/ia/custom/server.js');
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
  const { provider, currentKeyId } = await DIRECT_PROVIDERS[request.provider]();
  return {
    model: provider(request.model),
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
function describeAiError(error, provider, model) {
  if (error instanceof AiProviderError) return error.message;
  if (provider === "opencode-go") {
    const status = statusCodeOf(error);
    const known = status === null ? null : opencodeGoStatusMessage(status, model);
    if (known) return known;
  }
  if (provider === "command-code") {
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

export { describeAiError, prepareModel, samplingOptions, streamAi };
