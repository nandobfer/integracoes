"use client";
"use client";
import {
  defineIntegrationClient
} from "../chunk-YPY36ZQM.js";

// src/integrations/internal-api/index.ts
var INTERNAL_API_ID = "internal_api";

// src/integrations/internal-api/react.tsx
function internalApiClient(options = {}) {
  return defineIntegrationClient({ id: INTERNAL_API_ID, cards: options.cards });
}
export {
  internalApiClient
};
