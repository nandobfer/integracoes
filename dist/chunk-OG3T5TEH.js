import { clearAiCatalogCache, listAiModels, listAiAgents } from './chunk-YBPX7LHD.js';
import { verifyOpencodeGoKey } from './chunk-DUIMWGV6.js';
import { listGeminiModels } from './chunk-SFLLBSKR.js';
import { listJevModels } from './chunk-MRYB7BCJ.js';
import { listOpenaiModels } from './chunk-PHUNJHQZ.js';
import { getOpencodeInfo } from './chunk-Z4JIQ42T.js';
import { verifyCommandCodeKey } from './chunk-OAMZWGYO.js';
import { listDeepseekModels } from './chunk-VFBTFJM5.js';
import { listAnthropicModels } from './chunk-HQ366LXI.js';
import { getAiProviderKeyPool } from './chunk-PELDLOKP.js';
import { AiProviderError } from './chunk-FH4HXNFN.js';
import { getAiProvider, isCustomAiProviderId, AI_PROVIDERS } from './chunk-JUPN2MWD.js';
import { stepSignal, describeFetchError, fail, warnResult } from './chunk-Z22ZR6DJ.js';
import { getIntegration, isIntegrationConfigured } from './chunk-62TZ7HHC.js';
import { requireDefinition } from './chunk-UXG6YCBH.js';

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
async function checkEachKey(provider, emit, signal) {
  const pool = await getAiProviderKeyPool(getAiProvider(provider).integrationId);
  if (pool.length < 2) return null;
  const failures = [];
  for (const key of pool) {
    emit("step", `Conferindo a chave \u201C${key.name}\u201D`);
    try {
      if (isCustomAiProviderId(provider)) {
        const { listCustomModels } = await import('./modules/integrations/ia/custom/server.js');
        await listCustomModels(provider, stepSignal(signal, 2e4), key);
      } else {
        await KEY_CHECKS[provider](stepSignal(signal, 2e4), key);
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
  const { runIntegrationTest } = await import('./modules/server/test-runner.js');
  let configured = 0;
  let connected = 0;
  for (const provider of AI_PROVIDERS) {
    const resolved = await getIntegration(provider.integrationId);
    if (!isIntegrationConfigured(await requireDefinition(provider.integrationId), resolved)) {
      emit("info", `${provider.name}: n\xE3o configurado`);
      continue;
    }
    configured++;
    emit("step", `Testando ${provider.name}`);
    const result = await runIntegrationTest(provider.integrationId, {
      source: "manual",
      signal,
      emit: (level, message) => emit(level, `  ${provider.name}: ${message}`)
    });
    if (result.ok) connected++;
    emit(result.ok ? "success" : "error", `${provider.name}: ${result.message}`);
  }
  if (configured === 0) fail("Nenhum provedor configurado: configure ao menos um provedor na aba Provedores");
  if (connected === 0) fail("Nenhum provedor de IA conectado");
  if (connected < configured) return warnResult(`${connected} de ${configured} provedor(es) conectado(s)`);
  return `${connected} provedor(es) de IA conectado(s)`;
};

export { checkEachKey, testAiHub, testAnthropic, testCommandCode, testDeepseek, testGemini, testJev, testOpenai, testOpencode, testOpencodeGo };
