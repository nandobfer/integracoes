import { a as IntegrationServerAdapter, I as IntegrationTester } from '../adapter-wSD2wstm.js';
import '../definition-CqogNkQ0.js';
import '../registry-Bv9WFcqU.js';
import '../secret-box-CmUIpnom.js';
import '../log-format-CTL4yBIj.js';

declare const testInternalApi: IntegrationTester;
/** Explorador: chama a própria aplicação SEM injetar credencial; quem explora informa o Bearer do token. */
declare function internalApiServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;

export { internalApiServer, testInternalApi };
