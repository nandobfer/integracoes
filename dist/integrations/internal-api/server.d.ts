import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
export declare const testInternalApi: IntegrationTester;
/** Explorador: chama a própria aplicação SEM injetar credencial; quem explora informa o Bearer do token. */
export declare function internalApiServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
