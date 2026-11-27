import { I as IntegrationServerAdapter } from '../../../adapter-C1RKi1R9.js';
import { IntegrationTester } from '../../server/tester.js';
import '../../core/crons.js';
import '../../core/schedule.js';
import '../../core/definition.js';
import '../../core/fields.js';
import '../../core/registry.js';
import '../../server/secret-box.js';
import '../../server/store-types.js';
import '../../core/log-format.js';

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
