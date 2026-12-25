import { aiAppName } from "../config.js";
import { randomUUID } from "node:crypto";
import { loggerFor } from "../../../server/services.js";
import { getAiProvider, isAiReasoningLevel, isCustomAiProviderId } from "./providers.js";
import { AiProviderError } from "./errors.js";
import { opencodeGoStatusMessage } from "./opencode-go-errors.js";
import { commandCodeStatusMessage } from "./command-code-errors.js";
import { vercelGatewayStatusMessage } from "./vercel-gateway-models.js";
import { isAiSdkReasoningLevel } from "./reasoning-levels.js";
import { recordAiConsumption } from "./consumption.js";
import { tokenDetailsOf, tokensFromUsage } from "./pricing/usage.js";
import { addStepCost, opencodeSessionStepCost } from "./provider-cost.js";
import { isOpencodeGoReasoningLevel } from "./opencode-go-models.js";
const log = loggerFor({ module: "ai" });
const noDispose = async () => { };
const noCost = () => null;
/**
 * Provedores diretos por API key: a AI SDK traduz o `reasoning` para cada um. Os clientes entram
 * sob demanda: importá-los no topo custa centenas de ms em todo módulo que alcança a geração
 * (inclusive testes que nunca chamam a IA).
 */
const DIRECT_PROVIDERS = {
    anthropic: async () => (await import("./anthropic.js")).createAnthropicProvider(),
    openai: async () => (await import("./openai.js")).createOpenaiProvider(),
    deepseek: async () => (await import("./deepseek.js")).createDeepseekProvider(),
};
/** Modelo da AI SDK pronto para o provedor (exportado para o loop de ferramentas do Agente Opex). */
export async function prepareModel(request) {
    if (request.provider === "opencode") {
        const { createOpencodeProvider } = await import("./opencode.js");
        const { provider, directory } = await createOpencodeProvider();
        const model = provider(request.model, {
            agent: request.agent || undefined,
            variant: request.variant || undefined,
            sessionTitle: request.title ?? aiAppName(),
            location: directory ? { directory } : undefined,
            createNewSession: true,
            // Formulários (pergunta do agente) não têm quem responda: cancela e encerra o turno.
            formPolicy: "cancel",
            logger: false,
        });
        return { model, apiKeyId: null, takeStepCost: opencodeSessionStepCost, dispose: () => provider.dispose() };
    }
    if (request.provider === "gemini") {
        const { createGeminiProvider } = await import("./gemini.js");
        const { provider: google, currentKeyId } = await createGeminiProvider();
        return {
            model: google(request.model),
            get apiKeyId() {
                return currentKeyId();
            },
            providerOptions: request.variant ? { google: { thinkingConfig: { thinkingLevel: request.variant, includeThoughts: false } } } : undefined,
            takeStepCost: noCost,
            dispose: noDispose,
        };
    }
    if (request.provider === "opencode-go") {
        const { createOpencodeGoModel } = await import("./opencode-go.js");
        const { model, meter, currentKeyId } = await createOpencodeGoModel(request.model, { session: request.session, signal: request.signal, apiKeyId: request.apiKeyId, credential: request.credential });
        return {
            model,
            get apiKeyId() {
                return currentKeyId();
            },
            // O esforço vem da lista do próprio modelo (inclui `none` e `max`); a AI SDK traduz para cada API.
            reasoning: request.variant && isOpencodeGoReasoningLevel(request.variant) ? request.variant : undefined,
            takeStepCost: () => meter.take(),
            dispose: noDispose,
        };
    }
    if (request.provider === "command-code") {
        const { createCommandCodeModel } = await import("./command-code.js");
        const { model, currentKeyId } = await createCommandCodeModel(request.model, { session: request.session, signal: request.signal });
        return {
            model,
            get apiKeyId() {
                return currentKeyId();
            },
            // Esforços da lista do próprio modelo (catálogo); as respostas não informam custo.
            reasoning: request.variant && isAiSdkReasoningLevel(request.variant) ? request.variant : undefined,
            takeStepCost: noCost,
            dispose: noDispose,
        };
    }
    if (request.provider === "vercel-gateway") {
        const { createVercelGatewayModel } = await import("./vercel-gateway.js");
        const { vercelGatewayStepCost, isVercelGatewayReasoningLevel } = await import("./vercel-gateway-models.js");
        const { model, currentKeyId } = await createVercelGatewayModel(request.model);
        return {
            model,
            get apiKeyId() {
                return currentKeyId();
            },
            // Esforços da lista do próprio modelo (catálogo do Gateway); o custo cobrado vem em cada passo.
            reasoning: request.variant && isVercelGatewayReasoningLevel(request.variant) ? request.variant : undefined,
            takeStepCost: vercelGatewayStepCost,
            dispose: noDispose,
        };
    }
    if (request.provider === "jev")
        throw new AiProviderError("O JEV decide de forma estruturada e não gera texto");
    if (isCustomAiProviderId(request.provider)) {
        // Provedor customizado OpenAI compatible: chaveiro opcional e custo pelo preço manual do modelo.
        const { createCustomModel, customManualModel, meterCustomModel } = await import("../custom/server.js");
        const { model, currentKeyId } = await createCustomModel(request.provider, request.model, { endUser: request.endUser, origin: request.consumption?.origin ?? null });
        const metered = await meterCustomModel(model, await customManualModel(request.provider, request.model));
        return {
            model: metered.model,
            get apiKeyId() {
                return currentKeyId();
            },
            reasoning: request.variant && isAiReasoningLevel(request.variant) ? request.variant : undefined,
            takeStepCost: () => metered.take(),
            dispose: noDispose,
        };
    }
    const { provider, currentKeyId } = await DIRECT_PROVIDERS[request.provider]();
    return {
        model: provider(request.model),
        get apiKeyId() {
            return currentKeyId();
        },
        reasoning: request.variant && isAiReasoningLevel(request.variant) ? request.variant : undefined,
        takeStepCost: noCost,
        dispose: noDispose,
    };
}
/** Temperatura e máximo de tokens só nos provedores com amostragem. A Anthropic não aceita temperatura
 * com raciocínio ligado; nos modelos de raciocínio da OpenAI a AI SDK descarta o que não se aplica. */
export function samplingOptions(request) {
    if (!getAiProvider(request.provider).supportsSampling)
        return {};
    const skipTemperature = request.provider === "anthropic" && Boolean(request.variant);
    return {
        ...(request.temperature != null && !skipTemperature ? { temperature: request.temperature } : {}),
        ...(request.maxOutputTokens != null ? { maxOutputTokens: request.maxOutputTokens } : {}),
    };
}
function numberOrNull(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}
/** Status HTTP de um erro da AI SDK (`APICallError.statusCode`), sem depender do texto. */
function statusCodeOf(error) {
    const status = error?.statusCode;
    return typeof status === "number" ? status : null;
}
export function describeAiError(error, provider, model) {
    if (error instanceof AiProviderError)
        return error.message;
    if (provider === "opencode-go") {
        const status = statusCodeOf(error);
        const known = status === null ? null : opencodeGoStatusMessage(status, model);
        if (known)
            return known;
    }
    if (provider === "command-code") {
        const status = statusCodeOf(error);
        const body = error?.responseBody;
        const known = status === null ? null : commandCodeStatusMessage(status, { upgradeRequired: typeof body === "string" && /upgrade_required/i.test(body) });
        if (known)
            return known;
    }
    if (provider === "vercel-gateway") {
        const status = statusCodeOf(error);
        const known = status === null ? null : vercelGatewayStatusMessage(status);
        if (known)
            return known;
    }
    const message = error instanceof Error ? error.message : String(error);
    if (/401|unauthori[sz]ed|api key/i.test(message))
        return `Credencial recusada pelo provedor: ${message}`;
    if (/ECONNREFUSED|fetch failed|ENOTFOUND/i.test(message))
        return `Provedor inacessível: ${message}`;
    return message || "Falha desconhecida do provedor de IA";
}
/** Gera em streaming; nunca lança — falhas viram um evento `error` final. */
export async function* streamAi(request) {
    const startedAt = Date.now();
    // Identidade única por geração: o caminho de streaming gera no máximo um `done` por chamada.
    const consumptionKey = request.consumption ? `stream:${randomUUID()}` : null;
    let prepared;
    try {
        prepared = await prepareModel(request);
    }
    catch (error) {
        yield { type: "error", message: describeAiError(error, request.provider, request.model) };
        return;
    }
    let reasoningAnnounced = false;
    let failed = false;
    let cost = null;
    // OpenCode informa falhas do modelo só nos metadados do passo (`outcome: failed`), sem parte `error`.
    let stepError = null;
    try {
        // Mesmo motivo dos provedores: a SDK só entra quando alguém gera de fato.
        const { streamText } = await import("ai");
        const result = streamText({
            model: prepared.model,
            instructions: request.instructions,
            ...(request.files?.length
                ? { messages: [{ role: "user", content: [{ type: "text", text: request.prompt }, ...request.files.map((file) => ({ type: "file", data: file.data, mediaType: file.mediaType, ...(file.filename ? { filename: file.filename } : {}) }))] }] }
                : { prompt: request.prompt }),
            abortSignal: request.signal,
            providerOptions: prepared.providerOptions,
            ...(prepared.reasoning ? { reasoning: prepared.reasoning } : {}),
            ...samplingOptions(request),
        });
        for await (const part of result.fullStream) {
            switch (part.type) {
                case "text-delta":
                    if (part.text)
                        yield { type: "delta", text: part.text };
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
                    yield { type: "notice", message: "O agente pediu aprovação para usar uma ferramenta; aprovações não são suportadas aqui. Ajuste as permissões do agente no OpenCode." };
                    break;
                case "finish-step": {
                    const meta = part.providerMetadata?.opencode;
                    cost = addStepCost(cost, prepared.takeStepCost(part.providerMetadata));
                    if (typeof meta?.error?.message === "string")
                        stepError = meta.error.message;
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
                    }
                    else if (!failed) {
                        const usage = {
                            inputTokens: numberOrNull(part.totalUsage.inputTokens),
                            outputTokens: numberOrNull(part.totalUsage.outputTokens),
                            totalTokens: numberOrNull(part.totalUsage.totalTokens),
                            costUsd: cost?.costUsd ?? null,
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
                                tokenDetails: tokenDetailsOf(tokensFromUsage(part.totalUsage)),
                            });
                        }
                        yield {
                            type: "done",
                            finishReason: part.finishReason,
                            durationMs: Date.now() - startedAt,
                            usage,
                        };
                    }
                    break;
            }
        }
    }
    catch (error) {
        if (!request.signal?.aborted) {
            log.warn({ provider: request.provider, model: request.model, err: error instanceof Error ? error.message : error }, "[ai] falha na geração");
            yield { type: "error", message: describeAiError(error, request.provider, request.model) };
        }
    }
    finally {
        await prepared.dispose().catch(() => undefined);
    }
}
