import { createHash, randomBytes } from "node:crypto";
import { getIntegrationConfig } from "../../server/config.js";
import { DomainError, loggerFor, okResponse, parseBody, recordAudit, route, runAfterResponse } from "../../server/services.js";
import { getSmtpConfig, sendEmail } from "../smtp/mailer.js";
import { AUTH_INTEGRATION_ID, effectiveSignInMethods } from "./index.js";
import { PASSWORD_RESET_MIN_LENGTH_DEFAULT, PASSWORD_RESET_ROUTE_BASE, PASSWORD_RESET_TOKEN_INVALID_CODE, PASSWORD_RESET_TOKEN_INVALID_MESSAGE, PASSWORD_RESET_UNAVAILABLE_CODE, PASSWORD_RESET_UNAVAILABLE_MESSAGE, describeValidity, passwordResetAvailability, passwordResetConfirmSchema, passwordResetRequestSchema, passwordResetTexts, passwordResetVerifySchema, renderPasswordResetEmail, resolvePasswordResetValues, } from "./password-reset-shared.js";
import { mongoosePasswordResetStore } from "./password-reset-store.js";
export const PASSWORD_RESET_AUDIT_ACTIONS = { request: "SOLICITAR_REDEFINICAO_SENHA", reset: "REDEFINIR_SENHA" };
let configured = null;
/** Liga o "Esqueci minha senha" com as regras do app (chamado por `authServer({ passwordReset })`). */
export function configurePasswordReset(options) {
    configured = options ? { ...options, store: options.store ?? mongoosePasswordResetStore(options.model) } : null;
}
function options() {
    if (!configured)
        throw new DomainError(404, PASSWORD_RESET_UNAVAILABLE_MESSAGE, PASSWORD_RESET_UNAVAILABLE_CODE);
    return configured;
}
const log = () => loggerFor({ integrationId: AUTH_INTEGRATION_ID, source: "password-reset" });
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const now = () => configured?.now?.() ?? new Date();
const HOUR_MS = 60 * 60 * 1000;
/** `jo***@exemplo.com`: o suficiente para o log, sem o e-mail em claro. */
export function maskEmail(email) {
    const [user, domain] = email.split("@");
    if (!domain)
        return "***";
    return `${user.slice(0, 2)}***@${domain}`;
}
/** IP do cliente pelo proxy (`x-forwarded-for`, `x-real-ip`); `null` sem cabeçalho (o limite por IP não se aplica). */
export function clientIp(request) {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    return forwarded || request.headers.get("x-real-ip")?.trim() || null;
}
async function smtpConfigured() {
    try {
        return !(await getSmtpConfig()).mock;
    }
    catch {
        return false;
    }
}
async function currentSettings() {
    const raw = await getIntegrationConfig(AUTH_INTEGRATION_ID);
    const values = resolvePasswordResetValues(raw);
    const googleConfigured = Boolean(raw.clientId?.trim() && raw.clientSecret?.trim());
    const methods = effectiveSignInMethods({ emailPasswordEnabled: raw.emailPasswordEnabled, googleEnabled: raw.googleEnabled, googleConfigured });
    const availability = passwordResetAvailability({ enabled: Boolean(configured) && values.passwordResetEnabled, emailPasswordEnabled: methods.emailPassword, smtpConfigured: await smtpConfigured() });
    return { values, raw, ...availability };
}
async function availableSettings() {
    const settings = await currentSettings();
    if (!settings.available)
        throw new DomainError(404, PASSWORD_RESET_UNAVAILABLE_MESSAGE, PASSWORD_RESET_UNAVAILABLE_CODE);
    return settings;
}
/** O que as páginas públicas precisam: disponibilidade e textos. Nunca lança (falha cai nos padrões, indisponível). */
export async function getPasswordResetPublicSettings() {
    const passwordMinLength = configured?.passwordMinLength ?? PASSWORD_RESET_MIN_LENGTH_DEFAULT;
    try {
        const settings = await currentSettings();
        return { available: settings.available, reason: settings.reason, passwordMinLength, texts: passwordResetTexts(settings.raw) };
    }
    catch (error) {
        log().error({ err: error instanceof Error ? error.message : String(error) }, "[auth] Configuração do \"Esqueci minha senha\" indisponível");
        return { available: false, reason: "disabled", passwordMinLength, texts: passwordResetTexts({}) };
    }
}
/**
 * Pedido de link. Sempre termina igual para quem pediu (a rota responde 202 com a mesma mensagem): e-mail
 * desconhecido, conta inativa e limite atingido só gravam a tentativa. Com conta ativa, invalida os links anteriores,
 * grava o novo (só o hash) e envia o e-mail depois da resposta.
 */
export async function requestPasswordReset(email, ip) {
    const settings = await availableSettings();
    const app = options();
    const at = now();
    const emailHash = sha256(email);
    const ipHash = ip ? sha256(ip) : null;
    const since = new Date(at.getTime() - HOUR_MS);
    const [byEmail, byIp] = await Promise.all([app.store.countSince({ emailHash }, since), ipHash ? app.store.countSince({ ipHash }, since) : Promise.resolve(0)]);
    const limited = byEmail >= settings.values.passwordResetMaxPerEmailHour || (ipHash !== null && byIp >= settings.values.passwordResetMaxPerIpHour);
    const account = limited ? null : await app.accounts.findByEmail(email);
    if (limited || !account?.active) {
        await app.store.insert({ tokenHash: null, accountId: null, emailHash, ipHash, expiresAt: at, usedAt: null, createdAt: at });
        if (limited)
            log().warn({ email: maskEmail(email), byEmail, byIp }, "[auth] Limite de pedidos de redefinição de senha atingido");
        else
            log().info({ email: maskEmail(email), reason: account ? "inactive" : "unknown" }, "[auth] Pedido de redefinição de senha sem envio");
        return;
    }
    const token = randomBytes(32).toString("base64url");
    const ttl = settings.values.passwordResetTtlMinutes;
    await app.store.invalidatePending(account.id, at);
    await app.store.insert({ tokenHash: sha256(token), accountId: account.id, emailHash, ipHash, expiresAt: new Date(at.getTime() + ttl * 60_000), usedAt: null, createdAt: at });
    const message = renderPasswordResetEmail(settings.raw, { nome: account.name, link: app.resetUrl(token), validade: describeValidity(ttl), app: app.appName ?? "" });
    runAfterResponse("password-reset-email", async () => {
        await recordAudit({ userId: account.id, entidade: app.auditEntity ?? "Usuario", entidadeId: account.id, acao: PASSWORD_RESET_AUDIT_ACTIONS.request, depois: { validadeMin: ttl } });
        await sendEmail(account.email, message.subject, message.html);
        log().info({ accountId: account.id, email: maskEmail(account.email) }, "[auth] Link de redefinição de senha enviado");
    });
}
/** O link ainda vale? (sem consumir). */
export async function verifyPasswordResetToken(token) {
    await availableSettings();
    return Boolean(await options().store.findValid(sha256(token), now()));
}
/** Redefine a senha com o link (consumido de forma atômica) e, conforme a configuração, encerra as sessões abertas. */
export async function confirmPasswordReset(input) {
    const settings = await availableSettings();
    const app = options();
    const at = now();
    const record = await app.store.consume(sha256(input.token), at);
    if (!record?.accountId)
        throw new DomainError(400, PASSWORD_RESET_TOKEN_INVALID_MESSAGE, PASSWORD_RESET_TOKEN_INVALID_CODE);
    const endSessions = settings.values.passwordResetEndSessions;
    const result = await app.accounts.setPassword(record.accountId, input.senha, { endSessions });
    if (!result)
        throw new DomainError(400, PASSWORD_RESET_TOKEN_INVALID_MESSAGE, PASSWORD_RESET_TOKEN_INVALID_CODE);
    await app.store.invalidatePending(record.accountId, at);
    await recordAudit({
        userId: record.accountId,
        entidade: app.auditEntity ?? "Usuario",
        entidadeId: record.accountId,
        acao: PASSWORD_RESET_AUDIT_ACTIONS.reset,
        antes: { senhaDefinida: result.hadPassword },
        depois: { senhaDefinida: true, sessoesEncerradas: endSessions },
    });
    log().info({ accountId: record.accountId, endSessions }, "[auth] Senha redefinida pelo link");
}
const path = (action) => `${PASSWORD_RESET_ROUTE_BASE}/${action}`;
/** Rotas públicas (`/api/integrations/auth/password-reset/*`): a autenticação é o próprio link de uso único. */
export const PASSWORD_RESET_ROUTES = [
    // Aba "Esqueci minha senha" do editor: o SMTP da central tem host? (quem vê a Autenticação).
    route("GET", path("smtp"), async () => okResponse({ configured: await smtpConfigured() }), { action: "view" }),
    route("POST", path("request"), async ({ request }) => {
        const body = await parseBody(request, passwordResetRequestSchema);
        if (!body.ok)
            return body.response;
        await requestPasswordReset(body.data.email, clientIp(request));
        return okResponse({ requested: true }, { status: 202 });
    }, { public: true }),
    route("POST", path("verify"), async ({ request }) => {
        const body = await parseBody(request, passwordResetVerifySchema);
        if (!body.ok)
            return okResponse({ valid: false });
        return okResponse({ valid: await verifyPasswordResetToken(body.data.token) });
    }, { public: true }),
    route("POST", path("confirm"), async ({ request }) => {
        const body = await parseBody(request, passwordResetConfirmSchema(configured?.passwordMinLength));
        if (!body.ok)
            return body.response;
        await confirmPasswordReset(body.data);
        return okResponse({ reset: true });
    }, { public: true }),
];
