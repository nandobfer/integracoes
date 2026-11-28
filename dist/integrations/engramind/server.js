import { randomBytes, randomUUID } from "node:crypto";
import { EngramindError, clientStatus, createEngramindClient, createEngramindProxy, createWebhookHandler, engramindCodeOf, matchProxyRoute, proxySegments } from "@engramind/client/server";
import { integrationDebugChannel } from "../../core/definition.js";
import { defineIntegrationServer } from "../../server/adapter.js";
import { getIntegration } from "../../server/config.js";
import { integrationDebug } from "../../server/debug.js";
import { runtime } from "../../server/runtime.js";
import { DomainError, failResponse, loggerFor, okResponse, recordAudit, route } from "../../server/services.js";
import { fail, warnResult } from "../../server/tester.js";
import { APP_UNIVERSE_PROXY_PATH, ENGRAMIND_INTEGRATION_ID, ENGRAMIND_UPDATED_EVENT, ENGRAMIND_WEBHOOK_PATH, MEMORIES_FORBIDDEN_CODE, MEMORIES_READ_ONLY_MESSAGE, appUniverseAccessOf, } from "./index.js";
/**
 * Servidor do Engramind (modo app): a conexão (lida a cada chamada da integração), o cliente com a identidade do app,
 * o teste, a configuração automática (passos montados pelo app com as peças daqui, uma execução por vez em todas as
 * instâncias), o webhook assinado, as pendências e o proxy só leitura da rede do app. Os tokens nunca saem do servidor
 * nem vão para log, auditoria ou resposta.
 */
const REQUEST_TIMEOUT_MS = 10_000;
export const BOOTSTRAP_LEASE_MS = 2 * 60_000;
export const BOOTSTRAP_BUSY_MESSAGE = "Outra configuração automática está em andamento (em outra instância). Tente de novo em instantes.";
let configured = null;
function options() {
    if (!configured)
        throw new Error("@nandobfer/integracoes/engramind: registre engramindServer({ ... }) no runtime");
    return configured;
}
const log = () => loggerFor({ integrationId: ENGRAMIND_INTEGRATION_ID });
export const messageOf = (error) => (error instanceof Error ? error.message : String(error));
function publicOrigin(value) {
    const raw = value?.trim() || configured?.publicUrlFallback?.()?.trim();
    if (!raw)
        return null;
    try {
        return new URL(raw).origin;
    }
    catch {
        return null;
    }
}
/** Conexão configurada (URL base + token do app) ou `null`. */
export async function engramindConnection() {
    const { values } = await getIntegration(ENGRAMIND_INTEGRATION_ID);
    const baseUrl = values.baseUrl?.trim().replace(/\/+$/, "");
    const appToken = values.appToken?.trim();
    if (!baseUrl || !appToken)
        return null;
    const keys = new Set([options().primaryAgent.tokenKey, ...options().agentTokenKeys]);
    return {
        baseUrl,
        appToken,
        publicAppUrl: publicOrigin(values.publicAppUrl),
        webhookSecret: values.webhookSecret?.trim() || null,
        agentTokens: Object.fromEntries([...keys].map((key) => [key, values[key]?.trim() || null])),
    };
}
export function webhookUrlOf(publicAppUrl) {
    return `${publicAppUrl.replace(/\/+$/, "")}${configured?.webhookPath ?? ENGRAMIND_WEBHOOK_PATH}`;
}
/** Cliente com um token (o de app ou o de um agente), com a depuração da integração sem texto. */
export function engramindClientFor(baseUrl, token) {
    const dbg = integrationDebug(ENGRAMIND_INTEGRATION_ID);
    return createEngramindClient({
        baseUrl,
        token,
        userAgent: options().userAgent,
        timeoutMs: REQUEST_TIMEOUT_MS,
        onDebug: (entry) => {
            const line = `${entry.method} ${entry.url} → ${entry.status ?? "falha"} em ${entry.durationMs} ms`;
            if (entry.error || (entry.status ?? 500) >= 400)
                dbg.warn(line, entry.error ? { error: entry.error } : undefined);
            else
                dbg.response(line);
        },
    });
}
export async function engramindAppClient() {
    const connection = await engramindConnection();
    return connection ? engramindClientFor(connection.baseUrl, connection.appToken) : null;
}
/** Avisa a tela da integração (`{ type }`, sem textos nem valores). Nunca lança. */
export async function publishEngramind(payload) {
    try {
        await runtime().realtime?.trigger(integrationDebugChannel(ENGRAMIND_INTEGRATION_ID), ENGRAMIND_UPDATED_EVENT, payload);
    }
    catch (error) {
        log().debug({ err: messageOf(error) }, "[engramind] aviso de tempo real não publicado");
    }
}
/** Auditoria das operações da integração (entrada já sem segredos nem textos de memória). */
export async function auditEngramind(actorId, operation, acao, depois) {
    await recordAudit({ userId: actorId, entidade: configured?.auditEntity ?? "Engramind", entidadeId: operation, acao, ...(depois ? { depois } : {}) });
}
/** Assinatura idempotente: repetida igual é reaproveitada; com outro modo, é atualizada. */
export async function ensureSubscription(client, target, mode, agent) {
    try {
        const result = (await client.subscriptions.create({ agent, target, mode }));
        return { created: result.created !== false, channelCreated: result.channel_created === true };
    }
    catch (error) {
        if (engramindCodeOf(error) !== "SUBSCRIPTION_EXISTS")
            throw error;
        const details = error.details;
        let id = details?.existing?.id;
        if (!id) {
            const { subscriptions } = await client.subscriptions.list({ agent, limit: 200 });
            id = subscriptions.find((item) => item.target === target)?.id;
        }
        if (!id)
            throw error;
        await client.subscriptions.update(id, { mode, access: null, priority: null });
        return { created: false, channelCreated: false };
    }
}
/** Nome gravado com um ObjectId (versões antigas caíam no id quando faltava o nome): é renomeado. */
const HAS_OBJECT_ID = /[a-f0-9]{24}/i;
async function rename(client, slug, name, description) {
    await client.call("PATCH", `/v1/channels/${encodeURIComponent(slug)}`, { body: { name, description } }).catch((error) => {
        log().warn({ channel: slug, err: messageOf(error) }, "[engramind] nome do canal não atualizado");
    });
}
/** Canal que o app criou ao assinar: nome legível e restaurado se estiver arquivado; nome com id é corrigido. */
export async function tidyChannel(client, slug, name, description, channelCreated) {
    if (channelCreated) {
        await rename(client, slug, name, description);
        return "created";
    }
    const channel = await client.channels.get(slug);
    if (HAS_OBJECT_ID.test(channel.name ?? "") && !HAS_OBJECT_ID.test(name))
        await rename(client, slug, name, description);
    if (channel.archived_at) {
        await client.channels.restore(slug);
        return "restored";
    }
    return "exists";
}
/** O canal nasce quando o agente assina o alvo exato (`inject`); depois ganha o nome legível. */
export async function ensureAgentChannel(client, agent, slug, label) {
    const { channelCreated } = await ensureSubscription(client, slug, "inject", agent);
    return tidyChannel(client, slug, label.name, label.description, channelCreated);
}
export class BootstrapTokenError extends Error {
}
/** Valida o token configurado: precisa ser `kind: app` do app. */
export async function assertAppToken(client) {
    const app = options().app;
    const me = await client.whoami();
    if (me.kind !== "app")
        throw new BootstrapTokenError(`O token configurado é do tipo "${me.kind}": use um token de app (kind: app) do app ${app}, emitido no Opex.`);
    if (me.app?.slug !== app)
        throw new BootstrapTokenError(`O token é do app "${me.app?.slug ?? "?"}": use um token de app do app ${app}, emitido no Opex.`);
}
/** Passo "Validar o token do app". */
export function appTokenStep() {
    return {
        id: "whoami",
        label: "Validar o token do app",
        run: async ({ client }) => {
            await assertAppToken(client);
            return { status: "ok", message: `Token de app do app ${options().app}` };
        },
    };
}
/** Passo do agente: criado, reaproveitado ou reativado (nome e descrição atualizados). */
export function agentStep(id, label, agent) {
    return {
        id,
        label,
        run: async ({ client }) => {
            const name = await agent.name();
            try {
                const created = await client.agents.create({ app: options().app, slug: agent.identity, name, description: agent.description });
                if (created.disabled_at)
                    await client.agents.update(agent.slug, { disabled: false });
                return { status: "ok", message: created.created === false ? `${agent.slug} já existia` : `${agent.slug} criado` };
            }
            catch (error) {
                if (engramindCodeOf(error) !== "SLUG_ALREADY_EXISTS")
                    throw error;
                const current = await client.agents.get(agent.slug);
                await client.agents.update(agent.slug, { name, description: agent.description, ...(current.disabled_at ? { disabled: false } : {}) });
                return { status: "ok", message: current.disabled_at ? `${agent.slug} reativado` : `${agent.slug} já existia` };
            }
        },
    };
}
const tokenIdOf = (secret) => secret?.split(".")[1] ?? null;
async function listAgentTokens(client, slug) {
    const tokens = [];
    let cursor = null;
    for (let page = 0; page < 10; page++) {
        const result = await client.tokens.list({ agent: slug, limit: 100, cursor });
        tokens.push(...result.tokens);
        cursor = result.next_cursor;
        if (!cursor)
            break;
    }
    return tokens;
}
/**
 * Passo do token do agente: reaproveitado se ativo, válido e com os escopos; senão emitido, com troca condicional do
 * id (um token concorrente é revogado, nunca fica órfão), gravado cifrado e o anterior revogado.
 */
export function agentTokenStep(id, label, agent) {
    const sameScopes = (scopes) => scopes.length === agent.scopes.length && agent.scopes.every((scope) => scopes.includes(scope));
    return {
        id,
        label,
        run: async ({ client, connection, actorId }) => {
            const app = options();
            const storedId = tokenIdOf(connection.agentTokens[agent.secretKey] ?? null);
            const tokens = await listAgentTokens(client, agent.slug);
            const current = storedId ? tokens.find((token) => token.id === storedId) : undefined;
            const expired = current?.expires_at ? new Date(current.expires_at).getTime() <= Date.now() : false;
            if (current && current.status === "active" && !expired && sameScopes(current.scopes)) {
                await app.state.setTokenId(agent.stateKey, current.id).catch(() => undefined);
                return { status: "ok", message: "Token em uso" };
            }
            const previousId = await app.state.tokenId(agent.stateKey);
            const result = await client.tokens.issue({ kind: "agent", agent: agent.slug, scopes: [...agent.scopes], label: agent.tokenLabel });
            if (!result.secret)
                throw new Error(`O Engramind não devolveu o segredo do token de ${agent.slug}`);
            if (!(await app.state.swapTokenId(agent.stateKey, previousId, result.token.id))) {
                await client.tokens.revoke(result.token.id).catch((error) => log().warn({ err: messageOf(error) }, "[engramind] token concorrente do agente não revogado"));
                return { status: "warn", message: "Outra execução emitiu o token do agente ao mesmo tempo: o desta execução foi revogado" };
            }
            await app.writeManagedSecrets({ [agent.secretKey]: result.secret }, actorId);
            if (current && current.status === "active") {
                await client.tokens.revoke(current.id).catch((error) => log().warn({ err: messageOf(error) }, "[engramind] token anterior do agente não revogado"));
            }
            await auditEngramind(actorId, "issue_token", "CRIAR", { agente: agent.slug, token: result.token.id, anterior: current?.id ?? null, escopos: [...agent.scopes] });
            return { status: "ok", message: "Token emitido" };
        },
    };
}
/** Passo do webhook: segredo novo e URL do app (pulado se já está igual); marcador antes de mexer. */
export function webhookStep(noPublicUrlMessage = "Sem URL pública do app: sem tempo real das memórias.") {
    return {
        id: "webhook",
        label: "Webhook",
        run: async ({ client, connection, actorId }) => {
            const app = options();
            if (!connection.publicAppUrl)
                return { status: "warn", message: noPublicUrlMessage };
            const url = webhookUrlOf(connection.publicAppUrl);
            const remote = await client.apps.get(app.app);
            const state = await app.state.read();
            if (!state?.webhookPending && remote.webhook?.url === url && remote.webhook.secret.configured && connection.webhookSecret)
                return { status: "skipped", message: `Já registrado em ${url}` };
            const secret = randomBytes(48).toString("base64url");
            await app.state.setWebhookPending(true);
            await client.apps.updateWebhook(app.app, { url, secret });
            await app.writeManagedSecrets({ webhookSecret: secret }, actorId);
            await app.state.setWebhookPending(false);
            await auditEngramind(actorId, "update_app_webhook", "ATUALIZAR", { url });
            return { status: "ok", message: `Registrado em ${url}` };
        },
    };
}
const running = globalThis;
function toDto(steps, ok) {
    return { ok, ranAt: new Date().toISOString(), steps: steps.map((step) => ({ id: step.id, label: step.label, status: step.status, message: step.message, at: new Date(step.at).toISOString() })) };
}
/**
 * Roda a configuração automática. Uma por vez em todas as instâncias: no processo, uma chamada concorrente espera a
 * que está rodando; entre instâncias, a trava (2 min, renovada a cada passo) faz a segunda execução desistir sem
 * tocar no Engramind. Cada passo é auditado e logado, sem segredos; uma falha para no passo e mantém os anteriores.
 */
export function runEngramindBootstrap(actorId) {
    if (running.__integracoesEngramindBootstrap)
        return running.__integracoesEngramindBootstrap;
    const job = execute(actorId).finally(() => {
        running.__integracoesEngramindBootstrap = null;
    });
    running.__integracoesEngramindBootstrap = job;
    return job;
}
async function execute(actorId) {
    const app = options();
    const definitions = app.bootstrapSteps();
    const owner = randomUUID();
    const fresh = () => definitions.map((step) => ({ id: step.id, label: step.label, status: "pending", message: "", at: new Date() }));
    if (!(await app.state.acquireLease(owner, new Date(Date.now() + BOOTSTRAP_LEASE_MS)))) {
        log().info({ actorId }, "[engramind] configuração automática já em andamento em outra instância");
        const steps = fresh();
        steps[0] = { ...steps[0], status: "warn", message: BOOTSTRAP_BUSY_MESSAGE, at: new Date() };
        return toDto(steps, false);
    }
    try {
        return await executeLocked(actorId, definitions, fresh(), () => app.state.renewLease(owner, new Date(Date.now() + BOOTSTRAP_LEASE_MS)));
    }
    finally {
        await app.state.releaseLease(owner).catch((error) => log().warn({ err: messageOf(error) }, "[engramind] trava da configuração automática não liberada"));
    }
}
async function executeLocked(actorId, definitions, steps, renew) {
    const app = options();
    const connection = await engramindConnection();
    const save = async (ok) => {
        await app.state.saveBootstrap({ ranAt: new Date(), ok, steps });
        await publishEngramind({ type: "bootstrap.updated" });
    };
    if (!connection) {
        steps[0] = { ...steps[0], status: "error", message: "Configure a URL base do Engramind e o token do app antes", at: new Date() };
        await save(false);
        return toDto(steps, false);
    }
    const context = { client: engramindClientFor(connection.baseUrl, connection.appToken), connection, actorId, renew };
    let ok = true;
    for (let index = 0; index < steps.length; index++) {
        const step = steps[index];
        try {
            const result = await definitions[index].run(context);
            steps[index] = { ...step, ...result, at: new Date() };
            log().info({ step: step.id, status: result.status }, `[engramind] configuração automática: ${step.label}`);
        }
        catch (error) {
            ok = false;
            const message = engramindCodeOf(error) === "AUTH_INVALID" ? "O Engramind recusou o token do app (ENGRAMIND_AUTH_INVALID): emita outro no Opex e reconfigure a integração." : messageOf(error);
            steps[index] = { ...step, status: "error", message, at: new Date() };
            log().warn({ step: step.id, err: message }, `[engramind] configuração automática parou em: ${step.label}`);
            await auditEngramind(actorId, `bootstrap.${step.id}`, "EXECUTAR", { status: "error", mensagem: message });
            break;
        }
        await auditEngramind(actorId, `bootstrap.${step.id}`, "EXECUTAR", { status: steps[index].status, mensagem: steps[index].message });
        await save(false);
        await renew();
    }
    const finalOk = ok && steps.every((step) => step.status !== "error" && step.status !== "pending");
    await save(finalOk);
    return toDto(steps, finalOk);
}
// ---------------------------------------------------------------------------
// Estado, teste e webhook
// ---------------------------------------------------------------------------
/** Estado da integração para a tela (sem segredos: só se cada token existe). */
export async function getEngramindConnectionState() {
    const app = options();
    const [connection, state, health, pending] = await Promise.all([engramindConnection(), app.state.read(), app.memoryContext(), app.pendingWrites.summary()]);
    const bootstrap = state?.bootstrap;
    return {
        configured: Boolean(connection),
        webhookUrl: connection?.publicAppUrl ? webhookUrlOf(connection.publicAppUrl) : null,
        bootstrap: bootstrap?.steps
            ? {
                ok: Boolean(bootstrap.ok),
                ranAt: new Date(bootstrap.ranAt).toISOString(),
                steps: bootstrap.steps.map((step) => ({ id: step.id, label: step.label, status: step.status, message: step.message, at: new Date(step.at).toISOString() })),
            }
            : null,
        agentTokenConfigured: Boolean(connection?.agentTokens[app.primaryAgent.tokenKey]),
        webhookSecretConfigured: Boolean(connection?.webhookSecret),
        memoryContext: health,
        pending: { total: pending.total, lastRunAt: state?.pendingWrites?.lastRunAt ? new Date(state.pendingWrites.lastRunAt).toISOString() : null, failures: pending.failures },
    };
}
/**
 * Teste de conexão: serviço no ar (`/health/ready`), token de app do app, token do agente principal e o contexto do
 * canal dele. Sem token do agente: amarelo (rode a configuração automática).
 */
export const testEngramind = async ({ emit, signal }) => {
    const app = options();
    const connection = await engramindConnection();
    if (!connection)
        fail("Configure a URL base e o token do app");
    const appClient = engramindClientFor(connection.baseUrl, connection.appToken);
    const step = async (label, run) => {
        emit("step", label);
        try {
            return await run();
        }
        catch (error) {
            fail(engramindCodeOf(error) === "AUTH_INVALID" ? `${label}: o Engramind recusou o token` : `${label}: ${messageOf(error)}`);
        }
    };
    const ready = await step(`GET ${connection.baseUrl}/health/ready`, () => appClient.ready(signal));
    if (!ready.ready)
        fail(`Engramind fora do ar: ${ready.detail}`);
    const me = await step("whoami (token do app)", () => appClient.whoami());
    if (me.kind !== "app" || me.app?.slug !== app.app)
        fail(`O token não é um token de app do app ${app.app}`);
    emit("success", `Token de app do app ${app.app}`);
    const agentToken = connection.agentTokens[app.primaryAgent.tokenKey];
    if (!agentToken)
        return warnResult(`Conectado, mas sem ${app.primaryAgent.label.charAt(0).toLowerCase()}${app.primaryAgent.label.slice(1)}: execute a configuração automática`);
    const agent = engramindClientFor(connection.baseUrl, agentToken);
    await step(`whoami (${app.primaryAgent.label.charAt(0).toLowerCase()}${app.primaryAgent.label.slice(1)})`, () => agent.whoami());
    const view = await step(`contexto de ${app.primaryAgent.contextChannel}`, () => agent.context({ channels: [app.primaryAgent.contextChannel], format: "tagged" }));
    emit("success", `Contexto do canal global: ${view?.counts.full ?? 0} memória(s)`);
    return "Engramind respondendo";
};
/**
 * Webhook do Engramind (rota pública do app): autenticado só pela assinatura do segredo gravado na configuração
 * automática (sem assinatura válida → 401 sem corpo); evento repetido (`dedupe`) é descartado.
 */
export function createEngramindWebhook(input) {
    return createWebhookHandler({
        secret: async () => (await engramindConnection())?.webhookSecret ?? null,
        dedupe: input.dedupe,
        onEvent: input.onEvent,
        onError: (error) => log().warn({ err: messageOf(error) }, "[engramind] evento do webhook não processado"),
    });
}
// ---------------------------------------------------------------------------
// Rede do app (aba Memórias)
// ---------------------------------------------------------------------------
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
/** Proxy só leitura da rede do app. `client` injetável nos testes. */
export async function handleAppUniverseProxy(context, proxyOptions = {}) {
    const app = options();
    if (!(await app.canReadAppUniverse(context)))
        return json(403, { success: false, error: app.forbiddenMessage, code: MEMORIES_FORBIDDEN_CODE });
    const { request } = context;
    const segments = proxySegments(new URL(request.url).pathname, APP_UNIVERSE_PROXY_PATH);
    const operation = segments ? (matchProxyRoute(request.method, segments, "app")?.route.operation ?? null) : null;
    if (appUniverseAccessOf(operation) !== "view")
        return json(403, { success: false, error: MEMORIES_READ_ONLY_MESSAGE, code: "ENGRAMIND_READ_ONLY" });
    const proxy = createEngramindProxy({
        client: proxyOptions.client ?? engramindAppClient,
        mode: "app",
        basePath: APP_UNIVERSE_PROXY_PATH,
        onError: (error, matched) => log().warn({ operation: matched?.operation ?? null, err: messageOf(error) }, "[engramind] proxy da rede do app falhou"),
    });
    return proxy(request);
}
const MAX_CHANNEL_PAGES = 20;
/** Todos os canais que o token de app alcança (paginado, com teto). */
export async function listAppChannels(client) {
    const slugs = [];
    let cursor = null;
    for (let page = 0; page < MAX_CHANNEL_PAGES; page++) {
        const result = await client.channels.list(cursor ? { cursor } : undefined);
        slugs.push(...result.channels.map((channel) => channel.slug));
        cursor = result.next_cursor;
        if (!cursor)
            break;
    }
    return slugs;
}
/** Rótulos legíveis de todos os canais da rede do app (pelos nomes do app; nunca o id). */
export async function appUniverseLabels(labelOptions = {}) {
    const client = labelOptions.client === undefined ? await engramindAppClient() : labelOptions.client;
    if (!client)
        return {};
    return options().labelsFor(await listAppChannels(client));
}
export const ENGRAMIND_ROUTES = [
    route("GET", "engramind/connection", async () => okResponse(await getEngramindConnectionState())),
    route("POST", "engramind/connection/bootstrap", async ({ actor }) => okResponse(await runEngramindBootstrap(actor.id))),
    route("POST", "engramind/pending-writes", async ({ actor }) => {
        const result = await options().pendingWrites.flush();
        await auditEngramind(actor.id, "pending_writes.flush", "EXECUTAR", { ...result });
        return okResponse(result);
    }),
    route("DELETE", "engramind/pending-writes/:id", async ({ params, actor }) => {
        const id = decodeURIComponent(params.id);
        if (!(await options().pendingWrites.discard(id)))
            throw new DomainError(404, "Pendência não encontrada");
        await auditEngramind(actor.id, "pending_writes.discard", "EXCLUIR", { pendencia: id });
        await publishEngramind({ type: "pending.updated" });
        return okResponse({ id });
    }),
    ...["GET", "POST", "PUT", "PATCH", "DELETE"].map((method) => ({
        method,
        path: "engramind/universo/*",
        // Leitura para a central; escrita é recusada pelo próprio proxy (ENGRAMIND_READ_ONLY).
        action: "view",
        handler: (context) => handleAppUniverseProxy(context),
    })),
    route("GET", "engramind/universo-rotulos", async (context) => {
        const app = options();
        if (!(await app.canReadAppUniverse(context)))
            return failResponse(403, app.forbiddenMessage, MEMORIES_FORBIDDEN_CODE);
        try {
            return okResponse(await appUniverseLabels());
        }
        catch (error) {
            // Recusa do Engramind (ex.: token do app revogado): o status e a mensagem em pt-BR do cliente, como no proxy
            // da rede — nunca uma rede vazia nem o erro técnico.
            if (!(error instanceof EngramindError))
                throw error;
            log().warn({ status: error.status, code: error.code }, "[engramind] rótulos da rede do app: o Engramind recusou");
            return failResponse(clientStatus(error.status), error.message, error.code);
        }
    }),
];
export function engramindServer(extension) {
    const { app, userAgent, state, bootstrapSteps, pendingWrites, memoryContext, agentTokenKeys, primaryAgent, canReadAppUniverse, forbiddenMessage, labelsFor, writeManagedSecrets, publicUrlFallback, webhookPath, auditEntity, ...rest } = extension;
    configured = { app, userAgent, state, bootstrapSteps, pendingWrites, memoryContext, agentTokenKeys, primaryAgent, canReadAppUniverse, forbiddenMessage, labelsFor, writeManagedSecrets, publicUrlFallback, webhookPath, auditEntity };
    return defineIntegrationServer({ id: ENGRAMIND_INTEGRATION_ID, tester: testEngramind, ...rest, routes: [...ENGRAMIND_ROUTES, ...(rest.routes ?? [])] });
}
