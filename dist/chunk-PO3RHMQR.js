"use client";
import {
  useIntegrationStatusLive
} from "./chunk-CI2JFA3E.js";
import {
  useIntegrations
} from "./chunk-G3VHPUDQ.js";

// src/react/hooks/useTopLevelIntegrations.ts
function useTopLevelIntegrations() {
  const query = useIntegrations();
  const integrations = (query.data ?? []).filter((integration) => !integration.parent);
  useIntegrationStatusLive(integrations.map((integration) => integration.id));
  return { ...query, integrations };
}

export {
  useTopLevelIntegrations
};
