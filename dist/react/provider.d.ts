import { type ComponentType, type ReactNode } from "react";
import type { IntegrationDefinition } from "../core/definition";
import type { IntegrationRegistry } from "../core/registry";
import type { IntegrationClientAdapter, IntegrationsSlots } from "./adapter";
import { type IntegrationsHttpClient, type IntegrationsRealtimeClient } from "./runtime";
import type { TextareaProps } from "./ui/textarea";
export interface IntegrationsUiOverrides {
    /** Campo de texto longo (ex.: o do app com modo Vim). */
    Textarea?: ComponentType<TextareaProps>;
}
/** Componentes de ícone pelo nome usado em `IntegrationDefinition.icon` (ex.: ícones do lucide-react). */
export type IntegrationIcons = Readonly<Record<string, ComponentType<{
    className?: string;
    "aria-hidden"?: boolean;
}>>>;
export interface IntegrationsContextValue {
    registry: IntegrationRegistry;
    clients: readonly IntegrationClientAdapter[];
    slots: IntegrationsSlots;
    ui: IntegrationsUiOverrides;
    icons: IntegrationIcons;
}
export interface IntegrationsProviderProps {
    registry: IntegrationRegistry;
    clients?: readonly IntegrationClientAdapter[];
    /** Cliente HTTP do app, com `baseURL` na API (no Opex, o axios com `baseURL: "/api"`). */
    api: IntegrationsHttpClient;
    /** Prefixo absoluto da API para `fetch` direto (padrão: `/api`). */
    apiBasePath?: string;
    realtime?: IntegrationsRealtimeClient;
    /** Canal geral do app para os eventos de tela (padrão: `private-app`). */
    appChannel?: string;
    slots?: IntegrationsSlots;
    ui?: IntegrationsUiOverrides;
    /** Ícones pelo nome declarado nas definições (`icon`). */
    icons?: IntegrationIcons;
    children: ReactNode;
}
export declare function rememberDefinition(def: IntegrationDefinition): void;
/** Definição pelo id: a do registro do app ou a recebida da API. */
export declare function clientDefinition(id: string): IntegrationDefinition | undefined;
export declare function IntegrationsProvider({ registry, clients, api, apiBasePath, realtime, appChannel, slots, ui, icons, children }: IntegrationsProviderProps): import("react").JSX.Element;
export declare function useIntegrationsContext(): IntegrationsContextValue;
/** Overrides de UI sem exigir o provider (componentes da biblioteca usados fora da central). */
export declare function useIntegrationsUi(): IntegrationsUiOverrides;
export declare function useIntegrationIcons(): IntegrationIcons;
export declare function useIntegrationsRegistry(): IntegrationRegistry;
/** Adaptador de cliente da integração (pelo `id`, depois pelo `kind`). */
export declare function useClientAdapter(def: Pick<IntegrationDefinition, "id" | "kind"> | undefined): IntegrationClientAdapter | undefined;
