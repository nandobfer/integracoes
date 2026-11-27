// src/core/definition.ts
var EXPLORER_INTERNAL_BASE_URL = "internal";
function defineIntegration(definition) {
  return definition;
}
function extendDefinition(definition, extension) {
  return {
    ...definition,
    ...extension,
    publicFields: extension.publicFields ?? definition.publicFields,
    secretFields: extension.secretFields ?? definition.secretFields,
    cronJobs: [...definition.cronJobs ?? [], ...extension.cronJobs ?? []]
  };
}
function isActivatable(definition) {
  return definition.publicFields.some((field) => field.key === "active");
}
function defaultSwaggerUrl(definition, values) {
  if (!definition.defaultSwagger) return void 0;
  const base = values[definition.defaultSwagger.baseUrlField];
  if (typeof base !== "string" || !base.trim()) return void 0;
  return `${base.trim().replace(/\/+$/, "")}${definition.defaultSwagger.path}`;
}
var SWAGGER_URL_DESCRIPTION = "URL de uma documenta\xE7\xE3o OpenAPI 3.x (JSON): a especifica\xE7\xE3o (ex.: /openapi.json) ou a p\xE1gina do Swagger UI que a publica (ex.: /docs). Outros formatos n\xE3o s\xE3o aceitos.";
function integrationDebugChannel(id) {
  return `private-integration-${id}`;
}
var INTEGRATION_DEBUG_CHANNEL_PREFIX = "private-integration-";
var INTEGRATION_DEBUG_EVENT = "debug-log";
var INTEGRATION_STATUS_EVENT = "status-updated";

export { EXPLORER_INTERNAL_BASE_URL, INTEGRATION_DEBUG_CHANNEL_PREFIX, INTEGRATION_DEBUG_EVENT, INTEGRATION_STATUS_EVENT, SWAGGER_URL_DESCRIPTION, defaultSwaggerUrl, defineIntegration, extendDefinition, integrationDebugChannel, isActivatable };
