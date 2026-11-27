import { getIntegrationConfig } from "../../server/config.js";
import { defineIntegrationServer } from "../../server/adapter.js";
import { describeFetchError, fail } from "../../server/tester.js";
import { getRawPusherServer, isPusherServerConfigured } from "./connection.js";
import { PUSHER_INTEGRATION_ID } from "./index.js";
/** Servidor da integração Pusher: o cliente (`./connection`), o realtime da central, o teste de conexão e o adaptador. */
export { PusherNotConfiguredError, buildPusherServerOptions, getPusherPublicConfig, getPusherServer, getRawPusherServer, isPusherServerConfigured, pusher } from "./connection.js";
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
