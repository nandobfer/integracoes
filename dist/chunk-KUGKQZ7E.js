import { defineIntegration, EXPLORER_INTERNAL_BASE_URL } from './chunk-572SWGSS.js';

// src/integrations/internal-api/index.ts
var INTERNAL_API_ID = "internal_api";
var API_TOKENS_UPDATED_EVENT = "api-tokens-updated";
function internalApiIntegration(options) {
  const { specPath, ...overrides } = options;
  return defineIntegration({
    id: INTERNAL_API_ID,
    name: "API interna",
    description: "Documenta\xE7\xE3o e tokens dos endpoints p\xFAblicos do app (acesso por token)",
    defaultEnvironment: "interno",
    explorer: { baseUrlField: EXPLORER_INTERNAL_BASE_URL, authLabel: "Bearer com o token de sistema informado abaixo (n\xE3o \xE9 salvo)" },
    managedSwaggerPath: specPath,
    streamsDebugOverPusher: true,
    publicFields: [],
    secretFields: [],
    ...overrides
  });
}

export { API_TOKENS_UPDATED_EVENT, INTERNAL_API_ID, internalApiIntegration };
