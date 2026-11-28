import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
/**
 * Teste de conexão da Autenticação: os métodos efetivos, as durações da sessão e, com o Google ligado e configurado, o
 * documento OpenID e a troca de um código de teste no token endpoint (`invalid_client`/`unauthorized_client`
 * reprovam; `invalid_grant`/`redirect_uri_mismatch` provam as credenciais). Sem login real.
 */
export declare const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export declare const GOOGLE_OPENID_CONFIGURATION_URL = "https://accounts.google.com/.well-known/openid-configuration";
export declare const testAuth: IntegrationTester;
export declare function authServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
