import { AiProviderError } from './chunk-VIA2PAW3.js';
import { debugFetch, integrationDebug } from './chunk-PW23QMKS.js';
import { getIntegrationConfig } from './chunk-6UWZWFFF.js';
import { createOpencode } from 'ai-sdk-provider-opencode-sdk';

// src/integrations/ia/ai/opencode-skills.ts
function toOpencodeSkill(raw) {
  return { id: raw.id, name: raw.name || raw.id, description: raw.description?.trim() || null, path: raw.path ?? "", empty: !raw.content?.trim() };
}

// src/integrations/ia/ai/opencode.ts
var OPENCODE_USER = "opencode";
async function getOpencodeConnection() {
  const config = await getIntegrationConfig("ai_opencode");
  const baseUrl = config.baseUrl?.trim().replace(/\/+$/, "");
  if (!baseUrl) throw new AiProviderError("OpenCode sem URL do servidor: configure em Integra\xE7\xF5es \u203A Intelig\xEAncia Artificial \u203A OpenCode");
  const headers = { Accept: "application/json" };
  if (config.password) headers.Authorization = `Basic ${Buffer.from(`${OPENCODE_USER}:${config.password}`).toString("base64")}`;
  return { baseUrl, headers, directory: config.directory?.trim() || void 0 };
}
async function opencodeGet(path, signal, connection) {
  const conn = connection ?? await getOpencodeConnection();
  const query = conn.directory && path !== "/api/info" ? `?location[directory]=${encodeURIComponent(conn.directory)}` : "";
  let res;
  try {
    res = await debugFetch(integrationDebug("ai_opencode"), "OpenCode", `${conn.baseUrl}${path}${query}`, { headers: conn.headers, cache: "no-store", signal });
  } catch (error) {
    throw new AiProviderError(`N\xE3o foi poss\xEDvel conectar ao OpenCode em ${conn.baseUrl}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (res.status === 401) throw new AiProviderError("O OpenCode recusou a senha (HTTP 401): confira a senha do servidor");
  if (res.status === 404 && path === "/api/info") throw new AiProviderError("Servidor sem /api/info: \xE9 um OpenCode 1.x ou incompat\xEDvel (use o 2.x)");
  if (res.status === 404 && conn.directory)
    throw new AiProviderError(`O OpenCode respondeu HTTP 404 em ${path}: confira se o diret\xF3rio das sess\xF5es existe na m\xE1quina do OpenCode ("${conn.directory}")`);
  if (!res.ok) throw new AiProviderError(`O OpenCode respondeu HTTP ${res.status} em ${path}`);
  return await res.json();
}
function toOpencodeModel(raw) {
  const base = raw.cost?.find((tier) => !tier.tier) ?? raw.cost?.[0];
  return {
    id: `${raw.providerID}/${raw.id}`,
    name: raw.name ?? raw.id,
    variants: (raw.variants ?? []).map((variant) => variant.id),
    group: raw.providerID,
    contextWindow: raw.limit?.context ?? null,
    free: Boolean(base && !base.input && !base.output)
  };
}
async function listOpencodeModels(signal) {
  const body = await opencodeGet("/api/model", signal);
  return (body.data ?? []).filter((model) => model.enabled !== false && model.status !== "deprecated").map(toOpencodeModel).sort((a, b) => (a.group ?? "").localeCompare(b.group ?? "") || a.name.localeCompare(b.name));
}
async function listOpencodeAgents(signal) {
  const body = await opencodeGet("/api/agent", signal);
  return (body.data ?? []).filter((agent) => agent.mode !== "subagent" && !agent.hidden).map((agent) => ({ id: agent.id, name: agent.name ?? agent.id, description: agent.description ?? null }));
}
async function listOpencodeSkills(signal) {
  const body = await opencodeGet("/api/skill", signal);
  return (body.data ?? []).map(toOpencodeSkill).sort((a, b) => a.name.localeCompare(b.name));
}
async function getOpencodeInfo(signal) {
  const info = await opencodeGet("/api/info", signal);
  if (!info.version?.startsWith("2.")) throw new AiProviderError(`Vers\xE3o do OpenCode incompat\xEDvel (${info.version ?? "desconhecida"}): use o 2.x`);
  return { version: info.version };
}
async function createOpencodeProvider() {
  const conn = await getOpencodeConnection();
  const { Accept: _accept, ...headers } = conn.headers;
  return { provider: createOpencode({ baseUrl: conn.baseUrl, clientOptions: { headers } }), directory: conn.directory };
}

export { createOpencodeProvider, getOpencodeConnection, getOpencodeInfo, listOpencodeAgents, listOpencodeModels, listOpencodeSkills, opencodeGet, toOpencodeModel };
