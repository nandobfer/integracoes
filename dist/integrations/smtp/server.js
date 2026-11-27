import { defineIntegrationServer } from "../../server/adapter.js";
import { describeFetchError, fail } from "../../server/tester.js";
import { getIntegrationConfig } from "../../server/config.js";
import { verifyConnection } from "./mailer.js";
import { SMTP_INTEGRATION_ID } from "./index.js";
/** Servidor da integração SMTP: o envio (`./mailer`), o teste de conexão e o adaptador. */
export { isMockMode, getSmtpConfig, verifyConnection, sendEmail } from "./mailer.js";
export const testSmtp = async ({ emit }) => {
    const config = await getIntegrationConfig(SMTP_INTEGRATION_ID);
    if (!config.host)
        fail("Host SMTP não configurado (envios estão em modo simulado)");
    emit("step", `Conectando em ${config.host}:${config.port}${config.port === 465 ? " (TLS)" : ""}`);
    try {
        await verifyConnection();
    }
    catch (error) {
        fail(`Servidor SMTP recusou: ${describeFetchError(error)}`);
    }
    emit("success", "Servidor SMTP aceitou a conexão e a autenticação");
    return "SMTP pronto para enviar e-mails";
};
export function smtpServer(extension = {}) {
    return defineIntegrationServer({ id: SMTP_INTEGRATION_ID, tester: testSmtp, ...extension });
}
