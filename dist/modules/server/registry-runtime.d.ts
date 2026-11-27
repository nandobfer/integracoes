import { IntegrationDefinition } from '../core/definition.js';
import { IntegrationRegistry } from '../core/registry.js';
import { I as IntegrationServerAdapter } from '../../adapter-C1RKi1R9.js';
import '../core/crons.js';
import '../core/schedule.js';
import '../core/fields.js';
import './secret-box.js';
import './tester.js';
import '../core/log-format.js';
import './store-types.js';

declare function invalidateDynamicIntegrations(): void;
declare function activeRegistry(): Promise<IntegrationRegistry>;
declare function getDefinition(id: string): Promise<IntegrationDefinition | undefined>;
declare function requireDefinition(id: string): Promise<IntegrationDefinition>;
declare function serverAdapterFor(def: Pick<IntegrationDefinition, "id" | "kind">): IntegrationServerAdapter | undefined;

export { activeRegistry, getDefinition, invalidateDynamicIntegrations, requireDefinition, serverAdapterFor };
