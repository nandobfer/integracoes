"use client";
import {
  setClientRuntime
} from "./chunk-SYDHJBPP.js";

// src/react/provider.tsx
import { createContext, useContext } from "react";
import { jsx } from "react/jsx-runtime";
var IntegrationsContext = createContext(null);
var dynamicDefinitions = /* @__PURE__ */ new Map();
var currentRegistry = null;
function rememberDefinition(def) {
  if (!currentRegistry?.has(def.id)) dynamicDefinitions.set(def.id, def);
}
function clientDefinition(id) {
  return currentRegistry?.get(id) ?? dynamicDefinitions.get(id);
}
function IntegrationsProvider({ registry, clients = [], api, apiBasePath = "/api", realtime, appChannel, slots = {}, ui = {}, children }) {
  setClientRuntime({ api, apiBasePath, realtime, appChannel });
  currentRegistry = registry;
  return /* @__PURE__ */ jsx(IntegrationsContext.Provider, { value: { registry, clients, slots, ui }, children });
}
function useIntegrationsContext() {
  const value = useContext(IntegrationsContext);
  if (!value) throw new Error("@nandobfer/integracoes: envolva a central com <IntegrationsProvider>");
  return value;
}
function useIntegrationsUi() {
  return useContext(IntegrationsContext)?.ui ?? {};
}
function useIntegrationsRegistry() {
  return useIntegrationsContext().registry;
}
function useClientAdapter(def) {
  const { clients } = useIntegrationsContext();
  if (!def) return void 0;
  return clients.find((adapter) => adapter.id === def.id) ?? (def.kind ? clients.find((adapter) => adapter.kind === def.kind && !adapter.id) : void 0);
}

export {
  rememberDefinition,
  clientDefinition,
  IntegrationsProvider,
  useIntegrationsContext,
  useIntegrationsUi,
  useIntegrationsRegistry,
  useClientAdapter
};
