import nodemailer from "nodemailer";
import { getIntegration, getIntegrationConfig } from "../../server/config.js";
import { integrationDebug } from "../../server/debug.js";
import { defineIntegrationServer } from "../../server/adapter.js";
import { runtime } from "../../server/runtime.js";
import { describeFetchError, fail } from "../../server/tester.js";
import { SMTP_INTEGRATION_ID } from "./index.js";
/**
 * Serviço de e-mail. A configuração vem da integração "SMTP" (banco → ambiente legado → default),
 * resolvida a cada envio. O transporter é recriado quando a configuração muda (`version`).
 */
const dbg = () => integrationDebug(SMTP_INTEGRATION_ID);
let cached = null;
async function resolveSmtp() {
    const { values, version } = await getIntegration(SMTP_INTEGRATION_ID);
    const port = Number.isFinite(values.port) ? values.port : 587;
    return { version, host: values.host, port, user: values.user, password: values.password, from: values.from || values.user };
}
async function getTransporter() {
    const smtp = await resolveSmtp();
    if (!smtp.host)
        return null;
    if (cached?.version !== smtp.version) {
        dbg().step("Criando transporter SMTP", { host: smtp.host, port: smtp.port, user: smtp.user, secure: smtp.port === 465 });
        cached = {
            version: smtp.version,
            transporter: nodemailer.createTransport({
                host: smtp.host,
                port: smtp.port,
                secure: smtp.port === 465,
                auth: smtp.user || smtp.password ? { user: smtp.user, pass: smtp.password } : undefined,
            }),
        };
    }
    return { transporter: cached.transporter, from: smtp.from };
}
/** Sem host configurado, os envios são simulados (apenas logados). */
export const isMockMode = async () => !(await resolveSmtp()).host;
export const getSmtpConfig = async () => {
    const smtp = await resolveSmtp();
    return { host: smtp.host, port: smtp.port, from: smtp.from, mock: !smtp.host };
};
export const verifyConnection = async () => {
    const current = await getTransporter();
    if (!current)
        return;
    dbg().request("Verificando conexão SMTP");
    try {
        await current.transporter.verify();
    }
    catch (error) {
        dbg().error("Falha ao verificar a conexão SMTP", error);
        throw error;
    }
    dbg().success("Conexão SMTP verificada");
};
export const sendEmail = async (to, subject, html) => {
    const current = await getTransporter();
    if (!current) {
        dbg().warn("SMTP sem host configurado: envio simulado", { to, subject });
        runtime().logger.info({ to, subject }, "[smtp] Host não configurado: e-mail simulado (não enviado)");
        return;
    }
    dbg().request("Enviando e-mail", { to, subject, from: current.from, htmlLength: html.length });
    try {
        const info = await current.transporter.sendMail({ from: current.from, to, subject, html });
        dbg().success("E-mail enviado", { to, messageId: info.messageId, response: info.response });
    }
    catch (error) {
        dbg().error("Falha ao enviar e-mail", error, { to, subject });
        throw error;
    }
};
// Teste de conexão: transporter.verify().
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
