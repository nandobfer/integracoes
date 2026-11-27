import { testFxPtax, testModelsDev } from './chunk-H4TAJQPR.js';
import { aiKeyBillingSchema } from './chunk-XAXA7BD6.js';
import { testAiHub, testOpencode, testGemini, testAnthropic, testOpenai, testDeepseek, testOpencodeGo, testCommandCode, testJev } from './chunk-OG3T5TEH.js';
import { jevUsageQuerySchema } from './chunk-ANFA6QIK.js';
import { modelFavoriteSchema } from './chunk-77YLVEYJ.js';
import { opencodeUsageQuerySchema } from './chunk-IB2S7YJ3.js';
import { isUsageProviderId, usageQuerySchema } from './chunk-NS5VQRS6.js';
import { listCustomProviders, createCustomProvider, updateCustomProvider, deleteCustomProvider, customProviderDefinitions, testCustomProvider } from './chunk-ALO2GTFX.js';
import { supportsEmbeddingModels, listAiModels, listAiAgents, listAiSkills, AI_MODEL_KINDS } from './chunk-YBPX7LHD.js';
import { AiProviderError } from './chunk-FH4HXNFN.js';
import { AI_HUB_ID, AI_SUBSCRIPTION_DAYS_JOB_ID, FX_PTAX_JOB_ID, COMMAND_CODE_USAGE_JOB_ID, OPENCODE_GO_USAGE_JOB_ID } from './chunk-UBMYVCI5.js';
import { createAiApiKeySchema, updateAiApiKeySchema, aiApiKeySelectionSchema } from './chunk-DXIWOFN4.js';
import { AI_CUSTOM_PROVIDER_KIND } from './chunk-3LDBI2ID.js';
import { isAiProviderId } from './chunk-JUPN2MWD.js';
import { route, okResponse, parseBody, validationErrorResponse } from './chunk-2LBP6FIX.js';
import { DomainError } from './chunk-N7TAZHQI.js';
import { defineIntegrationServer, extendIntegrationServer } from './chunk-WUBXSXG6.js';
import { z } from 'zod';

var AI = "ai";
var searchParams = (request) => Object.fromEntries(new URL(request.url).searchParams);
var isKind = (value) => AI_MODEL_KINDS.includes(value);
function asDomain(error) {
  if (error instanceof AiProviderError) throw new DomainError(502, error.message, "AI_PROVIDER_ERROR");
  throw error;
}
async function keys() {
  return import('./modules/integrations/ia/features/ai/server/api-keys.js');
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
    const { getJevUsage } = await import('./modules/integrations/ia/features/ai/server/jev-usage.js');
    return okResponse(await getJevUsage(parsed.data));
  }, { mount: AI }),
  route("GET", "providers/opencode/usage", async ({ request }) => {
    const parsed = opencodeUsageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { getOpencodeUsage } = await import('./modules/integrations/ia/features/ai/server/opencode-usage.js');
    return okResponse(await getOpencodeUsage(parsed.data));
  }, { mount: AI }),
  /** Consumo medido dos provedores diretos (e dos customizados) por recurso, com `from`/`to` ISO opcionais. */
  route("GET", "providers/:provider/usage", async ({ params, request }) => {
    if (!isUsageProviderId(params.provider)) throw new DomainError(404, "Este provedor n\xE3o tem painel de consumo por esta rota", "AI_PROVIDER_NOT_FOUND");
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { getProviderUsage } = await import('./modules/integrations/ia/features/ai/server/provider-usage.js');
    return okResponse(await getProviderUsage(params.provider, parsed.data));
  }, { mount: AI }),
  route("GET", "quota/go", async ({ request }) => {
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { getOpencodeGoUsage } = await import('./modules/integrations/ia/features/opencode-quota/server/go-usage.js');
    return okResponse(await getOpencodeGoUsage(parsed.data));
  }, { mount: "opencode" }),
  route("POST", "quota/go/refresh", async ({ request }) => {
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { refreshOpencodeGoUsage } = await import('./modules/integrations/ia/features/opencode-quota/server/go-usage.js');
    return okResponse(await refreshOpencodeGoUsage(parsed.data));
  }, { mount: "opencode" }),
  route("GET", "usage", async ({ request }) => {
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { getCommandCodeUsage } = await import('./modules/integrations/ia/features/command-code-usage/server/usage.js');
    return okResponse(await getCommandCodeUsage(parsed.data));
  }, { mount: "command-code" }),
  route("POST", "usage/refresh", async ({ request }) => {
    const parsed = usageQuerySchema.safeParse(searchParams(request));
    if (!parsed.success) return validationErrorResponse(parsed.error);
    const { refreshCommandCodeUsage } = await import('./modules/integrations/ia/features/command-code-usage/server/usage.js');
    return okResponse(await refreshCommandCodeUsage(parsed.data));
  }, { mount: "command-code" })
];
var favoriteRoutes = [
  route("GET", "model-favorites", async ({ actor }) => {
    const { listModelFavorites } = await import('./modules/integrations/ia/features/ai/model-favorites/server/service.js');
    return okResponse(await listModelFavorites(actor.id));
  }, { mount: AI }),
  route("POST", "model-favorites", async ({ request, actor }) => {
    const body = await parseBody(request, modelFavoriteSchema);
    if (!body.ok) return body.response;
    const { addModelFavorite } = await import('./modules/integrations/ia/features/ai/model-favorites/server/service.js');
    return okResponse(await addModelFavorite(body.data, actor.id));
  }, { mount: AI }),
  route("DELETE", "model-favorites", async ({ request, actor }) => {
    const body = await parseBody(request, modelFavoriteSchema);
    if (!body.ok) return body.response;
    const { removeModelFavorite } = await import('./modules/integrations/ia/features/ai/model-favorites/server/service.js');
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
      [OPENCODE_GO_USAGE_JOB_ID]: async () => (await import('./modules/integrations/ia/features/opencode-quota/server/go-usage.js')).runOpencodeGoUsageRefresh(),
      [COMMAND_CODE_USAGE_JOB_ID]: async () => (await import('./modules/integrations/ia/features/command-code-usage/server/usage.js')).runCommandCodeUsageRefresh(),
      [FX_PTAX_JOB_ID]: async () => (await import('./modules/integrations/ia/features/ai-billing/server/fx.js')).runFxPtaxRoutine(),
      [AI_SUBSCRIPTION_DAYS_JOB_ID]: async () => (await import('./modules/integrations/ia/features/ai-billing/server/subscription-days.js')).runSubscriptionDaysRoutine()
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

export { AI_ROUTES, aiCostServerAdapters, aiServerAdapters };
