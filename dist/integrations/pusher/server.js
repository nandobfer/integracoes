import Pusher from "pusher";
import { getIntegration, getIntegrationConfig } from "../../server/config.js";
import { integrationDebug } from "../../server/debug.js";
import { defineIntegrationServer } from "../../server/adapter.js";
import { runtime } from "../../server/runtime.js";
import { describeFetchError, fail } from "../../server/tester.js";
import { parsePusherUrl } from "../../core/pusher-url.js";
import { PUSHER_INTEGRATION_ID } from "./index.js";
/**
 * Cliente Pusher do servidor, montado a partir da integração "Pusher".
 *
 * A configuração vem da integração (banco → ambiente) e o cliente é reconstruído quando a versão da
 * configuração muda — editar a tela passa a valer sem redeploy.
 */
let cached = null;
export class PusherNotConfiguredError extends Error {
    constructor() {
        super("Pusher não configurado: informe App ID, Key, Secret e Cluster (ou URL do host próprio) em Integrações › Pusher");
        this.name = "PusherNotConfiguredError";
    }
}
/**
 * Opções do cliente do servidor. Modo `host` (ex.: Soketi): host/porta/TLS vêm da URL; modo
 * `cluster`: Pusher na nuvem com TLS. `null` quando falta algo para o modo escolhido.
 */
export function buildPusherServerOptions(values) {
    if (!values.appId || !values.key || !values.secret)
        return null;
    const base = { appId: values.appId, key: values.key, secret: values.secret };
    if (values.mode === "host") {
        const endpoint = parsePusherUrl(values.url);
        if (!endpoint)
            return null;
        return { ...base, host: endpoint.host, port: String(endpoint.port), useTLS: endpoint.useTLS };
    }
    if (!values.cluster)
        return null;
    return { ...base, cluster: values.cluster, useTLS: true };
}
export async function isPusherServerConfigured() {
    const { values } = await getIntegration(PUSHER_INTEGRATION_ID);
    return buildPusherServerOptions(values) !== null;
}
/** Cliente sem instrumentação de debug — usado pelo próprio debug para evitar recursão. */
export async function getRawPusherServer() {
    const { values, version } = await getIntegration(PUSHER_INTEGRATION_ID);
    if (cached?.version === version)
        return cached.client;
    const options = buildPusherServerOptions(values);
    if (!options)
        throw new PusherNotConfiguredError();
    const client = new Pusher(options);
    cached = { version, client };
    return client;
}
export async function getPusherServer() {
    return getRawPusherServer();
}
/** Fachada instrumentada (debug da integração Pusher) com a API do `trigger`. */
export const pusher = {
    async trigger(...args) {
        const [channel, event] = args;
        const dbg = integrationDebug(PUSHER_INTEGRATION_ID);
        dbg.request(`trigger ${String(event)}`, { channel });
        try {
            const client = await getRawPusherServer();
            const response = await client.trigger(...args);
            dbg.response(`trigger ${String(event)}: HTTP ${response.status}`, { channel });
            return response;
        }
        catch (error) {
            dbg.error(`trigger ${String(event)} falhou`, error, { channel });
            throw error;
        }
    },
};
/**
 * Configuração pública do cliente (key, modo e cluster ou URL), com fallback para os valores do
 * servidor quando os campos "do cliente" estão vazios. Só envia o que vale para o modo ativo.
 * Nunca lança.
 */
export async function getPusherPublicConfig() {
    try {
        const values = await getIntegrationConfig(PUSHER_INTEGRATION_ID);
        const key = values.clientKey || values.key;
        if (values.mode === "host")
            return { key, mode: "host", url: values.clientUrl || values.url };
        return { key, mode: "cluster", cluster: values.clientCluster || values.cluster };
    }
    catch (error) {
        runtime().logger.warn({ err: error instanceof Error ? error.message : error }, "[pusher] Configuração pública indisponível");
        return {};
    }
}
/** Realtime da central (`IntegrationsServerDeps.realtime`) sobre o cliente sem instrumentação. */
export const pusherRealtime = {
    async trigger(channel, event, data) {
        const client = await getRawPusherServer();
        await client.trigger(channel, event, data);
    },
    isConfigured: isPusherServerConfigured,
};
// Teste de conexão: GET /channels.
export const testPusher = async ({ emit }) => {
    const pusherConfig = await getIntegrationConfig(PUSHER_INTEGRATION_ID);
    const target = pusherConfig.mode === "host" ? `host próprio ${pusherConfig.url ?? ""}`.trim() : `cluster ${pusherConfig.cluster}`;
    emit("step", `Autenticando na API REST do Pusher (GET /channels, ${target})`);
    let client;
    try {
        client = await getRawPusherServer();
    }
    catch (error) {
        fail(describeFetchError(error));
    }
    const res = await client.get({ path: "/channels" }).catch((error) => fail(`Pusher recusou: ${describeFetchError(error)}`));
    if (!res.ok)
        fail(`Pusher respondeu HTTP ${res.status}`);
    const body = (await res.json().catch(() => ({})));
    const count = Object.keys(body.channels ?? {}).length;
    emit("success", `Pusher respondeu HTTP ${res.status}; ${count} canal(is) ocupado(s)`);
    return "Credenciais do Pusher válidas";
};
export function pusherServer(extension = {}) {
    return defineIntegrationServer({ id: PUSHER_INTEGRATION_ID, tester: testPusher, ...extension });
}
