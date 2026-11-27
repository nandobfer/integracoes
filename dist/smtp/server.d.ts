import { a as IntegrationServerAdapter, I as IntegrationTester } from '../adapter-wSD2wstm.js';
import '../definition-CqogNkQ0.js';
import '../registry-Bv9WFcqU.js';
import '../secret-box-CmUIpnom.js';
import '../log-format-CTL4yBIj.js';

/** Sem host configurado, os envios são simulados (apenas logados). */
declare const isMockMode: () => Promise<boolean>;
declare const getSmtpConfig: () => Promise<{
    host: string | undefined;
    port: number;
    from: string | undefined;
    mock: boolean;
}>;
declare const verifyConnection: () => Promise<void>;
declare const sendEmail: (to: string, subject: string, html: string) => Promise<void>;
declare const testSmtp: IntegrationTester;
declare function smtpServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;

export { getSmtpConfig, isMockMode, sendEmail, smtpServer, testSmtp, verifyConnection };
