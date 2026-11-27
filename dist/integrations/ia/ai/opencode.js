import { createOpencode } from "ai-sdk-provider-opencode-sdk";
import { getIntegrationConfig } from "../../../server/config.js";
import { debugFetch, integrationDebug } from "../../../server/debug.js";
import { AiProviderError } from "./errors.js";
import { toOpencodeSkill } from "./opencode-skills.js";
/**
 * Servidor OpenCode 2.x (`opencode serve`) — SOMENTE servidor. Catálogo (modelos, agentes) pelas
 * rotas HTTP do servidor; geração pelo provider da Vercel AI SDK (`ai-sdk-provider-opencode-sdk`).
 * Autenticação Basic `opencode:<senha>` em toda rota.
 */
const OPENCODE_USER = "opencode";
export async function getOpencodeConnection() {
    const config = await getIntegrationConfig("ai_opencode");
    const baseUrl = config.baseUrl?.trim().replace(/\/+$/, "");
    if (!baseUrl)
        throw new AiProviderError("OpenCode sem URL do servidor: configure em Integrações › Inteligência Artificial › OpenCode");
    const headers = { Accept: "application/json" };
    if (config.password)
        headers.Authorization = `Basic ${Buffer.from(`${OPENCODE_USER}:${config.password}`).toString("base64")}`;
    return { baseUrl, headers, directory: config.directory?.trim() || undefined };
}
/** GET numa rota do servidor; erros viram mensagens acionáveis em pt-BR. */
export async function opencodeGet(path, signal, connection) {
    const conn = connection ?? (await getOpencodeConnection());
    const query = conn.directory && path !== "/api/info" ? `?location[directory]=${encodeURIComponent(conn.directory)}` : "";
    let res;
    try {
        res = await debugFetch(integrationDebug("ai_opencode"), "OpenCode", `${conn.baseUrl}${path}${query}`, { headers: conn.headers, cache: "no-store", signal });
    }
    catch (error) {
        throw new AiProviderError(`Não foi possível conectar ao OpenCode em ${conn.baseUrl}: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (res.status === 401)
        throw new AiProviderError("O OpenCode recusou a senha (HTTP 401): confira a senha do servidor");
    if (res.status === 404 && path === "/api/info")
        throw new AiProviderError("Servidor sem /api/info: é um OpenCode 1.x ou incompatível (use o 2.x)");
    if (res.status === 404 && conn.directory)
        throw new AiProviderError(`O OpenCode respondeu HTTP 404 em ${path}: confira se o diretório das sessões existe na máquina do OpenCode ("${conn.directory}")`);
    if (!res.ok)
        throw new AiProviderError(`O OpenCode respondeu HTTP ${res.status} em ${path}`);
    return (await res.json());
}
export function toOpencodeModel(raw) {
    const base = raw.cost?.find((tier) => !tier.tier) ?? raw.cost?.[0];
    return {
        id: `${raw.providerID}/${raw.id}`,
        name: raw.name ?? raw.id,
        variants: (raw.variants ?? []).map((variant) => variant.id),
        group: raw.providerID,
        contextWindow: raw.limit?.context ?? null,
        free: Boolean(base && !base.input && !base.output),
    };
}
export async function listOpencodeModels(signal) {
    const body = await opencodeGet("/api/model", signal);
    return (body.data ?? [])
        .filter((model) => model.enabled !== false && model.status !== "deprecated")
        .map(toOpencodeModel)
        .sort((a, b) => (a.group ?? "").localeCompare(b.group ?? "") || a.name.localeCompare(b.name));
}
/** Agentes que podem conduzir uma sessão (primários e visíveis). */
export async function listOpencodeAgents(signal) {
    const body = await opencodeGet("/api/agent", signal);
    return (body.data ?? [])
        .filter((agent) => agent.mode !== "subagent" && !agent.hidden)
        .map((agent) => ({ id: agent.id, name: agent.name ?? agent.id, description: agent.description ?? null }));
}
/** Skills instaladas no servidor (globais + as do diretório da integração), sem o conteúdo. */
export async function listOpencodeSkills(signal) {
    const body = await opencodeGet("/api/skill", signal);
    return (body.data ?? []).map(toOpencodeSkill).sort((a, b) => a.name.localeCompare(b.name));
}
export async function getOpencodeInfo(signal) {
    const info = await opencodeGet("/api/info", signal);
    if (!info.version?.startsWith("2."))
        throw new AiProviderError(`Versão do OpenCode incompatível (${info.version ?? "desconhecida"}): use o 2.x`);
    return { version: info.version };
}
/** Provider da Vercel AI SDK para uma chamada; descarte com `dispose()` ao terminar. */
export async function createOpencodeProvider() {
    const conn = await getOpencodeConnection();
    const { Accept: _accept, ...headers } = conn.headers;
    void _accept;
    return { provider: createOpencode({ baseUrl: conn.baseUrl, clientOptions: { headers } }), directory: conn.directory };
}
