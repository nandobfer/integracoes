import { I as IntegrationServerAdapter } from '../adapter-C1RKi1R9.js';
import { IntegrationTester } from '../modules/server/tester.js';
import '../modules/core/crons.js';
import '../modules/core/schedule.js';
import '../modules/core/definition.js';
import '../modules/core/fields.js';
import '../modules/core/registry.js';
import '../modules/server/secret-box.js';
import '../modules/server/store-types.js';
import '../modules/core/log-format.js';

declare const testInternalApi: IntegrationTester;
/** Explorador: chama a própria aplicação SEM injetar credencial; quem explora informa o Bearer do token. */
declare function internalApiServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;

export { internalApiServer, testInternalApi };
