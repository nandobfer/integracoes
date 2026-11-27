import { defineIntegration } from './chunk-MIQ6VNEW.js';

// src/integrations/pusher/index.ts
var PUSHER_INTEGRATION_ID = "pusher";
var PUSHER_MODE_OPTIONS = [
  { value: "cluster", label: "Cluster Pusher" },
  { value: "host", label: "Host pr\xF3prio" }
];
function pusherIntegration(overrides = {}) {
  return defineIntegration({
    id: PUSHER_INTEGRATION_ID,
    name: "Pusher",
    description: "Eventos em tempo real para as telas do app",
    defaultEnvironment: "externo",
    streamsDebugOverPusher: false,
    publicFields: [
      {
        key: "mode",
        label: "Conex\xE3o",
        description: "Cluster do Pusher na nuvem ou servidor pr\xF3prio compat\xEDvel (ex.: Soketi)",
        kind: "segmented",
        options: PUSHER_MODE_OPTIONS,
        env: ["PUSHER_MODE"],
        defaultValue: "cluster",
        required: true
      },
      { key: "appId", label: "App ID", kind: "text", env: ["PUSHER_APP_ID"], required: true },
      { key: "key", label: "Key", kind: "text", env: ["PUSHER_KEY"], required: true },
      {
        key: "cluster",
        label: "Cluster",
        kind: "text",
        env: ["PUSHER_CLUSTER"],
        defaultValue: "sa1",
        required: true,
        visibleWhen: { field: "mode", equals: "cluster" }
      },
      {
        key: "url",
        label: "URL do servidor",
        description: "Usada pelo servidor do app para publicar eventos",
        kind: "url",
        env: ["PUSHER_URL"],
        placeholder: "http://soketi:6001",
        required: true,
        urlOriginOnly: true,
        visibleWhen: { field: "mode", equals: "host" }
      },
      { key: "clientKey", label: "Key p\xFAblica do cliente", description: "Vazio usa a mesma Key do servidor", kind: "text", env: ["NEXT_PUBLIC_PUSHER_KEY"] },
      {
        key: "clientCluster",
        label: "Cluster p\xFAblico do cliente",
        description: "Vazio usa o mesmo cluster do servidor",
        kind: "text",
        env: ["NEXT_PUBLIC_PUSHER_CLUSTER"],
        visibleWhen: { field: "mode", equals: "cluster" }
      },
      {
        key: "clientUrl",
        label: "URL p\xFAblica do cliente",
        description: "Usada pelo navegador; vazio usa a URL do servidor. V\xE1rios endere\xE7os separados por v\xEDrgula (ex.: IP e dom\xEDnio): vale o de mesmo host da p\xE1gina. Aceita caminho de proxy",
        kind: "url",
        env: ["NEXT_PUBLIC_PUSHER_URL"],
        placeholder: "ws://192.168.0.64:6001, wss://dominio.com.br/prefixo/soketi",
        pusherClientUrls: true,
        visibleWhen: { field: "mode", equals: "host" }
      }
    ],
    secretFields: [{ key: "secret", label: "Secret", env: ["PUSHER_SECRET"], required: true }],
    ...overrides
  });
}

export { PUSHER_INTEGRATION_ID, PUSHER_MODE_OPTIONS, pusherIntegration };
