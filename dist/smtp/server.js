import { integrationDebug } from '../chunk-PW23QMKS.js';
import { defineIntegrationServer } from '../chunk-BOC7MDQ3.js';
import { fail, describeFetchError } from '../chunk-T6H7PMPJ.js';
import { getIntegrationConfig, getIntegration } from '../chunk-6UWZWFFF.js';
import '../chunk-FNJARSFE.js';
import '../chunk-3XECGDTX.js';
import '../chunk-TKNWVJ6Q.js';
import '../chunk-LY27AQUQ.js';
import { runtime } from '../chunk-W2OY6UOL.js';
import { SMTP_INTEGRATION_ID } from '../chunk-TN35YL5F.js';
import '../chunk-572SWGSS.js';
import nodemailer from 'nodemailer';

var dbg = () => integrationDebug(SMTP_INTEGRATION_ID);
var cached = null;
async function resolveSmtp() {
  const { values, version } = await getIntegration(SMTP_INTEGRATION_ID);
  const port = Number.isFinite(values.port) ? values.port : 587;
  return { version, host: values.host, port, user: values.user, password: values.password, from: values.from || values.user };
}
async function getTransporter() {
  const smtp = await resolveSmtp();
  if (!smtp.host) return null;
  if (cached?.version !== smtp.version) {
    dbg().step("Criando transporter SMTP", { host: smtp.host, port: smtp.port, user: smtp.user, secure: smtp.port === 465 });
    cached = {
      version: smtp.version,
      transporter: nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        auth: smtp.user || smtp.password ? { user: smtp.user, pass: smtp.password } : void 0
      })
    };
  }
  return { transporter: cached.transporter, from: smtp.from };
}
var isMockMode = async () => !(await resolveSmtp()).host;
var getSmtpConfig = async () => {
  const smtp = await resolveSmtp();
  return { host: smtp.host, port: smtp.port, from: smtp.from, mock: !smtp.host };
};
var verifyConnection = async () => {
  const current = await getTransporter();
  if (!current) return;
  dbg().request("Verificando conex\xE3o SMTP");
  try {
    await current.transporter.verify();
  } catch (error) {
    dbg().error("Falha ao verificar a conex\xE3o SMTP", error);
    throw error;
  }
  dbg().success("Conex\xE3o SMTP verificada");
};
var sendEmail = async (to, subject, html) => {
  const current = await getTransporter();
  if (!current) {
    dbg().warn("SMTP sem host configurado: envio simulado", { to, subject });
    runtime().logger.info({ to, subject }, "[smtp] Host n\xE3o configurado: e-mail simulado (n\xE3o enviado)");
    return;
  }
  dbg().request("Enviando e-mail", { to, subject, from: current.from, htmlLength: html.length });
  try {
    const info = await current.transporter.sendMail({ from: current.from, to, subject, html });
    dbg().success("E-mail enviado", { to, messageId: info.messageId, response: info.response });
  } catch (error) {
    dbg().error("Falha ao enviar e-mail", error, { to, subject });
    throw error;
  }
};
var testSmtp = async ({ emit }) => {
  const config = await getIntegrationConfig(SMTP_INTEGRATION_ID);
  if (!config.host) fail("Host SMTP n\xE3o configurado (envios est\xE3o em modo simulado)");
  emit("step", `Conectando em ${config.host}:${config.port}${config.port === 465 ? " (TLS)" : ""}`);
  try {
    await verifyConnection();
  } catch (error) {
    fail(`Servidor SMTP recusou: ${describeFetchError(error)}`);
  }
  emit("success", "Servidor SMTP aceitou a conex\xE3o e a autentica\xE7\xE3o");
  return "SMTP pronto para enviar e-mails";
};
function smtpServer(extension = {}) {
  return defineIntegrationServer({ id: SMTP_INTEGRATION_ID, tester: testSmtp, ...extension });
}

export { getSmtpConfig, isMockMode, sendEmail, smtpServer, testSmtp, verifyConnection };
