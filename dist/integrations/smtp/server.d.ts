import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
/** Sem host configurado, os envios são simulados (apenas logados). */
export declare const isMockMode: () => Promise<boolean>;
export declare const getSmtpConfig: () => Promise<{
    host: string | undefined;
    port: number;
    from: string | undefined;
    mock: boolean;
}>;
export declare const verifyConnection: () => Promise<void>;
export declare const sendEmail: (to: string, subject: string, html: string) => Promise<void>;
export declare const testSmtp: IntegrationTester;
export declare function smtpServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
