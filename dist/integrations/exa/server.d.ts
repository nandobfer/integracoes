import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { type ExaOutcome, type ExaPage, type ExaResult } from "./index";
/**
 * Cliente do Exa.ai (`https://api.exa.ai`): `fetch` direto, sem SDK, com a chave da integração no cabeçalho
 * `x-api-key`. A identidade enviada (`User-Agent`) é a do app (`exaServer({ userAgent })`), com um valor neutro por
 * padrão. Nunca lança: falha vira `{ ok: false }`.
 */
export declare const EXA_DEFAULT_USER_AGENT = "integracoes";
/** Identidade enviada ao Exa.ai (`User-Agent`). */
export declare function configureExa(options: {
    userAgent?: string;
}): void;
/** Busca na web (`/search`, tipo `auto`), com o texto de cada resultado cortado em `maxCharacters`. */
export declare function exaSearch(input: {
    query: string;
    numResults: number;
    maxCharacters?: number;
    signal?: AbortSignal;
}): Promise<ExaOutcome<ExaResult[]>>;
/** Texto das páginas (`/contents`), na ordem pedida; página não lida vem com `error`. */
export declare function exaContents(input: {
    urls: string[];
    maxCharacters?: number;
    signal?: AbortSignal;
}): Promise<ExaOutcome<ExaPage[]>>;
/** O Exa.ai tem a chave configurada (banco ou ambiente). */
export declare function isExaConfigured(): Promise<boolean>;
/** Teste de conexão: uma busca mínima. */
export declare const testExa: IntegrationTester;
export declare function exaServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind"> & {
    userAgent?: string;
}): IntegrationServerAdapter;
