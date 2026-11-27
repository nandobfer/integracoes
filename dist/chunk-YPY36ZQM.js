"use client";

// src/react/adapter.ts
function defineIntegrationClient(adapter) {
  return adapter;
}
function extendIntegrationClient(adapter, extension) {
  return { ...adapter, ...extension, pages: [...adapter.pages ?? [], ...extension.pages ?? []] };
}

// src/core/definition.ts
var SWAGGER_URL_DESCRIPTION = "URL de uma documenta\xE7\xE3o OpenAPI 3.x (JSON): a especifica\xE7\xE3o (ex.: /openapi.json) ou a p\xE1gina do Swagger UI que a publica (ex.: /docs). Outros formatos n\xE3o s\xE3o aceitos.";
function integrationDebugChannel(id) {
  return `private-integration-${id}`;
}
var INTEGRATION_DEBUG_EVENT = "debug-log";
var INTEGRATION_STATUS_EVENT = "status-updated";

export {
  defineIntegrationClient,
  extendIntegrationClient,
  SWAGGER_URL_DESCRIPTION,
  integrationDebugChannel,
  INTEGRATION_DEBUG_EVENT,
  INTEGRATION_STATUS_EVENT
};
