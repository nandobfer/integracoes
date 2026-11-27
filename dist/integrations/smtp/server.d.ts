import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
/** Servidor da integração SMTP: o envio (`./mailer`), o teste de conexão e o adaptador. */
export { isMockMode, getSmtpConfig, verifyConnection, sendEmail } from "./mailer";
export declare const testSmtp: IntegrationTester;
export declare function smtpServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
