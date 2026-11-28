import { type ComponentType, type ReactNode } from "react";
import type { IntegrationDefinition } from "../core/definition";
import type { IntegrationRegistry } from "../core/registry";
import type { IntegrationClientAdapter, IntegrationsSlots } from "./adapter";
import { type IntegrationsHttpClient, type IntegrationsRealtimeClient } from "./runtime";
import type { TextareaProps } from "./ui/textarea";
import { type IntegrationTabRouteHook } from "./central/tabs/useIntegrationTab";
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
    /** Roteador de abas do app (`null`: abas em `?aba=`). */
    tabRoute: IntegrationTabRouteHook | null;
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
    /**
     * Roteador das abas das páginas de integração (padrão: `?aba=`). Com ele, a aba segue o formato do app (ex.: no
     * caminho, `/integracoes/<id>/<aba>`) e todo subcaminho de uma integração sem página própria abre a página dela.
     */
    tabRoute?: IntegrationTabRouteHook;
    children: ReactNode;
}
export declare function rememberDefinition(def: IntegrationDefinition): void;
/** Definição pelo id: a do registro do app ou a recebida da API. */
export declare function clientDefinition(id: string): IntegrationDefinition | undefined;
export declare function IntegrationsProvider({ registry, clients, api, apiBasePath, realtime, appChannel, slots, ui, icons, tabRoute, children }: IntegrationsProviderProps): import("react").JSX.Element;
/** Caminho da página de uma integração (inclusive as criadas em tempo de execução, pela `path` da definição). */
export declare function integrationPagePath(registry: IntegrationRegistry, def: Pick<IntegrationDefinition, "id" | "path">): string;
export declare function useIntegrationsContext(): IntegrationsContextValue;
/** Overrides de UI sem exigir o provider (componentes da biblioteca usados fora da central). */
export declare function useIntegrationsUi(): IntegrationsUiOverrides;
export declare function useIntegrationIcons(): IntegrationIcons;
export declare function useIntegrationsRegistry(): IntegrationRegistry;
/** Adaptador de cliente da integração (pelo `id`, depois pelo `kind`). */
export declare function useClientAdapter(def: Pick<IntegrationDefinition, "id" | "kind"> | undefined): IntegrationClientAdapter | undefined;
/** Atributos do elemento destacável `id` (`slots.targetProps`; vazio sem o provider ou sem o slot). */
export declare function useTargetProps(id: string): Record<string, string | undefined>;
/** Renderizador de Markdown do app (`slots.renderMarkdown`), ou `null` para o texto cru. */
export declare function useMarkdownRenderer(): ((markdown: string) => ReactNode) | null;
