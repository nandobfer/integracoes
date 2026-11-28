"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext } from "react";
import { setClientRuntime } from "./runtime.js";
const IntegrationsContext = createContext(null);
/** Definições recebidas da API (integrações criadas em tempo de execução, ex.: provedores customizados). */
const dynamicDefinitions = new Map();
let currentRegistry = null;
export function rememberDefinition(def) {
    if (!currentRegistry?.has(def.id))
        dynamicDefinitions.set(def.id, def);
}
/** Definição pelo id: a do registro do app ou a recebida da API. */
export function clientDefinition(id) {
    return currentRegistry?.get(id) ?? dynamicDefinitions.get(id);
}
const NO_ICONS = {};
export function IntegrationsProvider({ registry, clients = [], api, apiBasePath = "/api", realtime, appChannel, slots = {}, ui = {}, icons = NO_ICONS, children }) {
    // Singleton de módulo atualizado no render: hooks e funções fora da árvore leem a mesma configuração.
    setClientRuntime({ api, apiBasePath, realtime, appChannel });
    currentRegistry = registry;
    return _jsx(IntegrationsContext.Provider, { value: { registry, clients, slots, ui, icons }, children: children });
}
export function useIntegrationsContext() {
    const value = useContext(IntegrationsContext);
    if (!value)
        throw new Error("@nandobfer/integracoes: envolva a central com <IntegrationsProvider>");
    return value;
}
/** Overrides de UI sem exigir o provider (componentes da biblioteca usados fora da central). */
export function useIntegrationsUi() {
    return useContext(IntegrationsContext)?.ui ?? {};
}
export function useIntegrationIcons() {
    return useContext(IntegrationsContext)?.icons ?? NO_ICONS;
}
export function useIntegrationsRegistry() {
    return useIntegrationsContext().registry;
}
/** Adaptador de cliente da integração (pelo `id`, depois pelo `kind`). */
export function useClientAdapter(def) {
    const { clients } = useIntegrationsContext();
    if (!def)
        return undefined;
    return clients.find((adapter) => adapter.id === def.id) ?? (def.kind ? clients.find((adapter) => adapter.kind === def.kind && !adapter.id) : undefined);
}
