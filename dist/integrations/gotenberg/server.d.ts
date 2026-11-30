import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
/** Servidor da integração Gotenberg (PDF): o cliente (`./client`), o teste de conexão e o adaptador. */
export { convertHtml, convertOfficeDocument, GOTENBERG_OFFICE_ROUTE, screenshotHtml, gotenbergHealth, gotenbergTarget, GOTENBERG_PDF_ROUTE, GOTENBERG_SCREENSHOT_ROUTE, GOTENBERG_HEALTH_TIMEOUT_MS } from "./client";
export type { GotenbergFormFields, GotenbergHealth, GotenbergTarget } from "./client";
/** HTML mínimo da conversão de fumaça do teste de conexão. */
export declare const GOTENBERG_SMOKE_HTML = "<!doctype html><html><head><meta charset=\"utf-8\"><title>Teste</title></head><body><p>Teste de conex\u00E3o</p></body></html>";
/**
 * Teste de conexão: `GET /health` (Gotenberg e Chromium `up`) e a conversão de um HTML mínimo em PDF dentro
 * do tempo limite da integração. Toda falha volta como mensagem em pt-BR (`fail`), nunca como exceção crua.
 */
export declare const testGotenberg: IntegrationTester;
export declare function gotenbergServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
