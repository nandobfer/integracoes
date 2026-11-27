import { AI_PROVIDER_IDS } from './chunk-L4LATXDH.js';

// src/integrations/ia/features/ai/model-favorites/constants.ts
var AI_MODEL_FAVORITES_UPDATED_EVENT = "ai-model-favorites-updated";
var AI_MODEL_FAVORITES_AUDIT_ENTITY = "ModelosFavoritos";
var MODEL_FAVORITE_PROVIDERS = [...AI_PROVIDER_IDS, "local"];
var MODEL_FAVORITE_ID_MAX = 300;

export { AI_MODEL_FAVORITES_AUDIT_ENTITY, AI_MODEL_FAVORITES_UPDATED_EVENT, MODEL_FAVORITE_ID_MAX, MODEL_FAVORITE_PROVIDERS };
