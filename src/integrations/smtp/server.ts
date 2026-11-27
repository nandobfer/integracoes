import nodemailer, { type Transporter } from "nodemailer"
import { getIntegration, getIntegrationConfig } from "../../server/config"
import { integrationDebug } from "../../server/debug"
import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { runtime } from "../../server/runtime"
import { describeFetchError, fail, type IntegrationTester } from "../../server/tester"
import { SMTP_INTEGRATION_ID, type SmtpValues } from "./index"

/**
 * Serviço de e-mail. A configuração vem da integração "SMTP" (banco → ambiente legado → default),
 * resolvida a cada envio. O transporter é recriado quando a configuração muda (`version`).
 */

const dbg = () => integrationDebug(SMTP_INTEGRATION_ID)

let cached: { version: string; transporter: Transporter } | null = null

async function resolveSmtp() {
    const { values, version } = await getIntegration<SmtpValues>(SMTP_INTEGRATION_ID)
    const port = Number.isFinite(values.port) ? values.port : 587
    return { version, host: values.host, port, user: values.user, password: values.password, from: values.from || values.user }
}

async function getTransporter(): Promise<{ transporter: Transporter; from?: string } | null> {
    const smtp = await resolveSmtp()
    if (!smtp.host) return null
    if (cached?.version !== smtp.version) {
        dbg().step("Criando transporter SMTP", { host: smtp.host, port: smtp.port, user: smtp.user, secure: smtp.port === 465 })
        cached = {
            version: smtp.version,
            transporter: nodemailer.createTransport({
                host: smtp.host,
                port: smtp.port,
                secure: smtp.port === 465,
                auth: smtp.user || smtp.password ? { user: smtp.user, pass: smtp.password } : undefined,
            }),
        }
    }
    return { transporter: cached.transporter, from: smtp.from }
}

/** Sem host configurado, os envios são simulados (apenas logados). */
export const isMockMode = async (): Promise<boolean> => !(await resolveSmtp()).host

export const getSmtpConfig = async () => {
    const smtp = await resolveSmtp()
    return { host: smtp.host, port: smtp.port, from: smtp.from, mock: !smtp.host }
}

export const verifyConnection = async (): Promise<void> => {
    const current = await getTransporter()
    if (!current) return
    dbg().request("Verificando conexão SMTP")
    try {
        await current.transporter.verify()
    } catch (error) {
        dbg().error("Falha ao verificar a conexão SMTP", error)
        throw error
    }
    dbg().success("Conexão SMTP verificada")
}

export const sendEmail = async (to: string, subject: string, html: string) => {
    const current = await getTransporter()
    if (!current) {
        dbg().warn("SMTP sem host configurado: envio simulado", { to, subject })
        runtime().logger.info({ to, subject }, "[smtp] Host não configurado: e-mail simulado (não enviado)")
        return
    }
    dbg().request("Enviando e-mail", { to, subject, from: current.from, htmlLength: html.length })
    try {
        const info = await current.transporter.sendMail({ from: current.from, to, subject, html })
        dbg().success("E-mail enviado", { to, messageId: info.messageId, response: info.response })
    } catch (error) {
        dbg().error("Falha ao enviar e-mail", error, { to, subject })
        throw error
    }
}

// Teste de conexão: transporter.verify().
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
