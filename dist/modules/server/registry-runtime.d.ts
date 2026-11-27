import type { IntegrationDefinition } from "../core/definition";
import type { IntegrationRegistry } from "../core/registry";
import type { IntegrationServerAdapter } from "./adapter";
export declare function invalidateDynamicIntegrations(): void;
export declare function activeRegistry(): Promise<IntegrationRegistry>;
export declare function getDefinition(id: string): Promise<IntegrationDefinition | undefined>;
export declare function requireDefinition(id: string): Promise<IntegrationDefinition>;
export declare function serverAdapterFor(def: Pick<IntegrationDefinition, "id" | "kind">): IntegrationServerAdapter | undefined;
