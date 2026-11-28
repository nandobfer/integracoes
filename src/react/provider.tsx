"use client"

import { createContext, useContext, type ComponentType, type ReactNode } from "react"
import type { IntegrationDefinition } from "../core/definition"
import type { IntegrationRegistry } from "../core/registry"
import type { IntegrationClientAdapter, IntegrationsSlots } from "./adapter"
import { setClientRuntime, type IntegrationsHttpClient, type IntegrationsRealtimeClient } from "./runtime"
import type { TextareaProps } from "./ui/textarea"

export interface IntegrationsUiOverrides {
    /** Campo de texto longo (ex.: o do app com modo Vim). */
    Textarea?: ComponentType<TextareaProps>
}

/** Componentes de ícone pelo nome usado em `IntegrationDefinition.icon` (ex.: ícones do lucide-react). */
export type IntegrationIcons = Readonly<Record<string, ComponentType<{ className?: string; "aria-hidden"?: boolean }>>>

export interface IntegrationsContextValue {
    registry: IntegrationRegistry
    clients: readonly IntegrationClientAdapter[]
    slots: IntegrationsSlots
    ui: IntegrationsUiOverrides
    icons: IntegrationIcons
}

const IntegrationsContext = createContext<IntegrationsContextValue | null>(null)

export interface IntegrationsProviderProps {
    registry: IntegrationRegistry
    clients?: readonly IntegrationClientAdapter[]
    /** Cliente HTTP do app, com `baseURL` na API (no Opex, o axios com `baseURL: "/api"`). */
    api: IntegrationsHttpClient
    /** Prefixo absoluto da API para `fetch` direto (padrão: `/api`). */
    apiBasePath?: string
    realtime?: IntegrationsRealtimeClient
    /** Canal geral do app para os eventos de tela (padrão: `private-app`). */
    appChannel?: string
    slots?: IntegrationsSlots
    ui?: IntegrationsUiOverrides
    /** Ícones pelo nome declarado nas definições (`icon`). */
    icons?: IntegrationIcons
    children: ReactNode
}

/** Definições recebidas da API (integrações criadas em tempo de execução, ex.: provedores customizados). */
const dynamicDefinitions = new Map<string, IntegrationDefinition>()
let currentRegistry: IntegrationRegistry | null = null

export function rememberDefinition(def: IntegrationDefinition): void {
    if (!currentRegistry?.has(def.id)) dynamicDefinitions.set(def.id, def)
}

/** Definição pelo id: a do registro do app ou a recebida da API. */
export function clientDefinition(id: string): IntegrationDefinition | undefined {
    return currentRegistry?.get(id) ?? dynamicDefinitions.get(id)
}

const NO_ICONS: IntegrationIcons = {}

export function IntegrationsProvider({ registry, clients = [], api, apiBasePath = "/api", realtime, appChannel, slots = {}, ui = {}, icons = NO_ICONS, children }: IntegrationsProviderProps) {
    // Singleton de módulo atualizado no render: hooks e funções fora da árvore leem a mesma configuração.
    setClientRuntime({ api, apiBasePath, realtime, appChannel })
    currentRegistry = registry
    return <IntegrationsContext.Provider value={{ registry, clients, slots, ui, icons }}>{children}</IntegrationsContext.Provider>
}

export function useIntegrationsContext(): IntegrationsContextValue {
    const value = useContext(IntegrationsContext)
    if (!value) throw new Error("@nandobfer/integracoes: envolva a central com <IntegrationsProvider>")
    return value
}

/** Overrides de UI sem exigir o provider (componentes da biblioteca usados fora da central). */
export function useIntegrationsUi(): IntegrationsUiOverrides {
    return useContext(IntegrationsContext)?.ui ?? {}
}

export function useIntegrationIcons(): IntegrationIcons {
    return useContext(IntegrationsContext)?.icons ?? NO_ICONS
}

export function useIntegrationsRegistry(): IntegrationRegistry {
    return useIntegrationsContext().registry
}

/** Adaptador de cliente da integração (pelo `id`, depois pelo `kind`). */
export function useClientAdapter(def: Pick<IntegrationDefinition, "id" | "kind"> | undefined): IntegrationClientAdapter | undefined {
    const { clients } = useIntegrationsContext()
    if (!def) return undefined
    return clients.find((adapter) => adapter.id === def.id) ?? (def.kind ? clients.find((adapter) => adapter.kind === def.kind && !adapter.id) : undefined)
}
