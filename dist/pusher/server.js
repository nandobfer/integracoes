import { PUSHER_INTEGRATION_ID } from '../chunk-2CFL5JGT.js';
import { parsePusherUrl } from '../chunk-OJQAJMAB.js';
import { integrationDebug } from '../chunk-PW23QMKS.js';
import { defineIntegrationServer } from '../chunk-BOC7MDQ3.js';
import { fail, describeFetchError } from '../chunk-T6H7PMPJ.js';
import { getIntegration, getIntegrationConfig } from '../chunk-6UWZWFFF.js';
import '../chunk-FNJARSFE.js';
import '../chunk-3XECGDTX.js';
import '../chunk-TKNWVJ6Q.js';
import '../chunk-LY27AQUQ.js';
import { runtime } from '../chunk-W2OY6UOL.js';
import '../chunk-572SWGSS.js';
import Pusher from 'pusher';

var cached = null;
var PusherNotConfiguredError = class extends Error {
  constructor() {
    super("Pusher n\xE3o configurado: informe App ID, Key, Secret e Cluster (ou URL do host pr\xF3prio) em Integra\xE7\xF5es \u203A Pusher");
    this.name = "PusherNotConfiguredError";
  }
};
function buildPusherServerOptions(values) {
  if (!values.appId || !values.key || !values.secret) return null;
  const base = { appId: values.appId, key: values.key, secret: values.secret };
  if (values.mode === "host") {
    const endpoint = parsePusherUrl(values.url);
    if (!endpoint) return null;
    return { ...base, host: endpoint.host, port: String(endpoint.port), useTLS: endpoint.useTLS };
  }
  if (!values.cluster) return null;
  return { ...base, cluster: values.cluster, useTLS: true };
}
async function isPusherServerConfigured() {
  const { values } = await getIntegration(PUSHER_INTEGRATION_ID);
  return buildPusherServerOptions(values) !== null;
}
async function getRawPusherServer() {
  const { values, version } = await getIntegration(PUSHER_INTEGRATION_ID);
  if (cached?.version === version) return cached.client;
  const options = buildPusherServerOptions(values);
  if (!options) throw new PusherNotConfiguredError();
  const client = new Pusher(options);
  cached = { version, client };
  return client;
}
async function getPusherServer() {
  return getRawPusherServer();
}
var pusher = {
  async trigger(...args) {
    const [channel, event] = args;
    const dbg = integrationDebug(PUSHER_INTEGRATION_ID);
    dbg.request(`trigger ${String(event)}`, { channel });
    try {
      const client = await getRawPusherServer();
      const response = await client.trigger(...args);
      dbg.response(`trigger ${String(event)}: HTTP ${response.status}`, { channel });
      return response;
    } catch (error) {
      dbg.error(`trigger ${String(event)} falhou`, error, { channel });
      throw error;
    }
  }
};
async function getPusherPublicConfig() {
  try {
    const values = await getIntegrationConfig(PUSHER_INTEGRATION_ID);
    const key = values.clientKey || values.key;
    if (values.mode === "host") return { key, mode: "host", url: values.clientUrl || values.url };
    return { key, mode: "cluster", cluster: values.clientCluster || values.cluster };
  } catch (error) {
    runtime().logger.warn({ err: error instanceof Error ? error.message : error }, "[pusher] Configura\xE7\xE3o p\xFAblica indispon\xEDvel");
    return {};
  }
}
var pusherRealtime = {
  async trigger(channel, event, data) {
    const client = await getRawPusherServer();
    await client.trigger(channel, event, data);
  },
  isConfigured: isPusherServerConfigured
};
var testPusher = async ({ emit }) => {
  const pusherConfig = await getIntegrationConfig(PUSHER_INTEGRATION_ID);
  const target = pusherConfig.mode === "host" ? `host pr\xF3prio ${pusherConfig.url ?? ""}`.trim() : `cluster ${pusherConfig.cluster}`;
  emit("step", `Autenticando na API REST do Pusher (GET /channels, ${target})`);
  let client;
  try {
    client = await getRawPusherServer();
  } catch (error) {
    fail(describeFetchError(error));
  }
  const res = await client.get({ path: "/channels" }).catch((error) => fail(`Pusher recusou: ${describeFetchError(error)}`));
  if (!res.ok) fail(`Pusher respondeu HTTP ${res.status}`);
  const body = await res.json().catch(() => ({}));
  const count = Object.keys(body.channels ?? {}).length;
  emit("success", `Pusher respondeu HTTP ${res.status}; ${count} canal(is) ocupado(s)`);
  return "Credenciais do Pusher v\xE1lidas";
};
function pusherServer(extension = {}) {
  return defineIntegrationServer({ id: PUSHER_INTEGRATION_ID, tester: testPusher, ...extension });
}

export { PusherNotConfiguredError, buildPusherServerOptions, getPusherPublicConfig, getPusherServer, getRawPusherServer, isPusherServerConfigured, pusher, pusherRealtime, pusherServer, testPusher };
