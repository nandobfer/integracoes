import * as React from 'react';
import { ComponentType, ReactNode } from 'react';
import { I as IntegrationDefinition } from '../../definition-ELfpJZ_a.js';
import { C as CronJobDeclaration, b as CronJobCapabilities } from '../../crons-C8xbExL1.js';
import { IntegrationClientAdapter, IntegrationsSlots } from './adapter.js';
import { IntegrationsHttpClient, IntegrationsRealtimeClient } from './runtime.js';
import { TextareaProps } from './ui/textarea.js';
import '../../fields-PhumHk9B.js';
import '../../schedule-nqa7kdJS.js';
import '../../dto-Cl-HaLTZ.js';
import '../../log-format-0j9xpxM5.js';
import './central/detail/draft.js';
import '../../schemas-DqR1QC9L.js';
import 'zod';
import './ui/form-grid.js';

type IntegrationPathMatch = {
    kind: "list";
} | {
    kind: "integration";
    id: string;
    rest: string[];
} | {
    kind: "redirect";
    to: string;
};
interface IntegrationRegistry {
    readonly basePath: string;
    /** Todas as integrações ativas (inclusive filhas), na ordem do registro. */
    all(): readonly IntegrationDefinition[];
    /** Integrações "Em desenvolvimento" (só a linha informativa). */
    inDevelopment(): readonly IntegrationDefinition[];
    get(id: string): IntegrationDefinition | undefined;
    require(id: string): IntegrationDefinition;
    has(id: string): boolean;
    /** Fora da lista principal: só as que não têm `parent`. */
    topLevel(): readonly IntegrationDefinition[];
    children(parentId: string): readonly IntegrationDefinition[];
    path(id: string): string;
    hasCustomPath(id: string): boolean;
    /** Interpreta os segmentos depois da base (`/integracoes/<...slug>`). */
    match(slug: readonly string[]): IntegrationPathMatch | null;
    /** Rotinas internas declaradas pelas integrações, na ordem do registro. */
    cronJobs(): readonly CronJobDeclaration[];
    cronJobCapabilities(jobId: string): CronJobCapabilities;
    withDynamic(extra: readonly IntegrationDefinition[]): IntegrationRegistry;
}

interface IntegrationsUiOverrides {
    /** Campo de texto longo (ex.: o do app com modo Vim). */
    Textarea?: ComponentType<TextareaProps>;
}
interface IntegrationsContextValue {
    registry: IntegrationRegistry;
    clients: readonly IntegrationClientAdapter[];
    slots: IntegrationsSlots;
    ui: IntegrationsUiOverrides;
}
interface IntegrationsProviderProps {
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
    children: ReactNode;
}
declare function rememberDefinition(def: IntegrationDefinition): void;
/** Definição pelo id: a do registro do app ou a recebida da API. */
declare function clientDefinition(id: string): IntegrationDefinition | undefined;
declare function IntegrationsProvider({ registry, clients, api, apiBasePath, realtime, appChannel, slots, ui, children }: IntegrationsProviderProps): React.JSX.Element;
declare function useIntegrationsContext(): IntegrationsContextValue;
/** Overrides de UI sem exigir o provider (componentes da biblioteca usados fora da central). */
declare function useIntegrationsUi(): IntegrationsUiOverrides;
declare function useIntegrationsRegistry(): IntegrationRegistry;
/** Adaptador de cliente da integração (pelo `id`, depois pelo `kind`). */
declare function useClientAdapter(def: Pick<IntegrationDefinition, "id" | "kind"> | undefined): IntegrationClientAdapter | undefined;

export { type IntegrationsContextValue, IntegrationsProvider, type IntegrationsProviderProps, type IntegrationsUiOverrides, clientDefinition, rememberDefinition, useClientAdapter, useIntegrationsContext, useIntegrationsRegistry, useIntegrationsUi };
