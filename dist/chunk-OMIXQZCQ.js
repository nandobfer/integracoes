"use client";
import {
  defineIntegrationClient
} from "./chunk-AT6RB5DF.js";

// src/integrations/internal-api/react.tsx
import { INTERNAL_API_ID } from "@nandobfer/integracoes/modules/integrations/internal-api/index";
function internalApiClient(options = {}) {
  return defineIntegrationClient({ id: INTERNAL_API_ID, cards: options.cards });
}

export {
  internalApiClient
};
