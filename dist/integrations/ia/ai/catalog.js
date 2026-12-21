import { dbConnect } from "../../../server/services.js";
import { persistence } from "../../../server/persistence.js";
import { requireDefinition } from "../../../server/registry-runtime.js";
import { getIntegration, isIntegrationConfigured } from "../../../server/config.js";
import { listAnthropicModels } from "./anthropic.js";
import { listCommandCodeModels } from "./command-code.js";
import { listDeepseekModels } from "./deepseek.js";
import { listGeminiDecisionModels, listGeminiEmbeddingModels, listGeminiModels } from "./gemini.js";
import { listJevModels } from "./jev.js";
import { listOpenaiDecisionModels, listOpenaiEmbeddingModels, listOpenaiModels } from "./openai.js";
import { listOpencodeGoModels } from "./opencode-go.js";
import { listVercelGatewayDecisionModels, listVercelGatewayModels } from "./vercel-gateway.js";
import { listOpencodeAgents, listOpencodeModels, listOpencodeSkills } from "./opencode.js";
import { getAiProvider, isCustomAiProviderId, listAiProviders } from "./providers.js";
/**
 * Catálogo dos provedores de IA (SOMENTE servidor): situação de cada provedor e modelos/agentes
 * disponíveis, com cache curto por configuração (`version` da integração).
 */
const MODEL_LISTERS = {
    opencode: listOpencodeModels,
    gemini: listGeminiModels,
    anthropic: listAnthropicModels,
    openai: listOpenaiModels,
    deepseek: listDeepseekModels,
    "opencode-go": listOpencodeGoModels,
    "command-code": listCommandCodeModels,
    jev: listJevModels,
    "vercel-gateway": listVercelGatewayModels,
};
export const AI_MODEL_KINDS = ["chat", "embedding", "decision"];
const EMBEDDING_MODEL_LISTERS = {
    gemini: listGeminiEmbeddingModels,
    openai: listOpenaiEmbeddingModels,
};
/** O provedor lista modelos de embedding. */
export const supportsEmbeddingModels = (providerId) => providerId in EMBEDDING_MODEL_LISTERS;
const DECISION_MODEL_LISTERS = {
    gemini: listGeminiDecisionModels,
    openai: listOpenaiDecisionModels,
    "vercel-gateway": listVercelGatewayDecisionModels,
    jev: listJevModels,
};
/** O provedor lista modelos de decisão. */
export const supportsDecisionModels = (providerId) => providerId in DECISION_MODEL_LISTERS;
const CACHE_MS = 2 * 60_000;
const cache = new Map();
async function cached(key, load, fresh) {
    const hit = cache.get(key);
    if (!fresh && hit && Date.now() - hit.at < CACHE_MS)
        return hit.value;
    const value = await load();
    cache.set(key, { at: Date.now(), value });
    return value;
}
export function clearAiCatalogCache() {
    cache.clear();
}
/** Situação dos provedores fixos e dos customizados. */
export async function getAiProviderStatuses() {
    await dbConnect();
    const { listCustomProviders } = await import("../custom/server.js");
    await listCustomProviders();
    const providers = listAiProviders();
    const statuses = await (await persistence()).statuses.list(providers.map((p) => p.integrationId));
    return Promise.all(providers.map(async (provider) => {
        const resolved = await getIntegration(provider.integrationId);
        const configured = isIntegrationConfigured(await requireDefinition(provider.integrationId), resolved);
        const status = statuses.find((item) => item.integrationId === provider.integrationId)?.status;
        return {
            id: provider.id,
            integrationId: provider.integrationId,
            name: provider.name,
            configured,
            connected: configured && (status === "ok" || status === "warn"),
        };
    }));
}
export async function listAiModels(providerId, options = {}) {
    const { version } = await getIntegration(getAiProvider(providerId).integrationId);
    if (options.kind === "embedding") {
        const lister = EMBEDDING_MODEL_LISTERS[providerId];
        if (!lister)
            return [];
        return cached(`models:embedding:${providerId}:${version}`, () => lister(options.signal), options.fresh === true);
    }
    if (options.kind === "decision") {
        const lister = DECISION_MODEL_LISTERS[providerId];
        if (!lister)
            return [];
        return cached(`models:decision:${providerId}:${version}`, () => lister(options.signal), options.fresh === true);
    }
    if (isCustomAiProviderId(providerId)) {
        const { listCustomModels, getCustomProvider } = await import("../custom/server.js");
        const custom = await getCustomProvider(providerId.slice("custom-".length));
        return cached(`models:${providerId}:${version}:${custom?.updatedAt ?? ""}`, () => listCustomModels(providerId, options.signal), options.fresh === true);
    }
    return cached(`models:${providerId}:${version}`, () => MODEL_LISTERS[providerId](options.signal), options.fresh === true);
}
export async function listAiAgents(options = {}) {
    const { version } = await getIntegration("ai_opencode");
    return cached(`agents:${version}`, () => listOpencodeAgents(options.signal), options.fresh === true);
}
/** Skills instaladas no servidor OpenCode (cache curto, como os agentes). */
export async function listAiSkills(options = {}) {
    const { version } = await getIntegration("ai_opencode");
    return cached(`skills:${version}`, () => listOpencodeSkills(options.signal), options.fresh === true);
}
