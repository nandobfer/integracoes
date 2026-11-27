import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { describeFetchError, fail, type IntegrationTester } from "../../server/tester"
import { getIntegrationConfig } from "../../server/config"
import { verifyConnection } from "./mailer"
import { SMTP_INTEGRATION_ID, type SmtpValues } from "./index"

/** Servidor da integração SMTP: o envio (`./mailer`), o teste de conexão e o adaptador. */
export { isMockMode, getSmtpConfig, verifyConnection, sendEmail } from "./mailer"

export const testSmtp: IntegrationTester = async ({ emit }) => {
    const config = await getIntegrationConfig<SmtpValues>(SMTP_INTEGRATION_ID)
    if (!config.host) fail("Host SMTP não configurado (envios estão em modo simulado)")
    emit("step", `Conectando em ${config.host}:${config.port}${config.port === 465 ? " (TLS)" : ""}`)
    try {
        await verifyConnection()
    } catch (error) {
        fail(`Servidor SMTP recusou: ${describeFetchError(error)}`)
    }
    emit("success", "Servidor SMTP aceitou a conexão e a autenticação")
    return "SMTP pronto para enviar e-mails"
}

export function smtpServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> = {}): IntegrationServerAdapter {
    return defineIntegrationServer({ id: SMTP_INTEGRATION_ID, tester: testSmtp, ...extension })
}
