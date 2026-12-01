import { renderBrandedEmail } from "./email-layout.js";
/**
 * "Confirmação de cadastro" — parte PURA do módulo Autenticação: o e-mail que avisa a pessoa de que a conta foi criada
 * (autocadastro, primeiro login com Google ou conta criada pela administração com senha). Sem link de uso único:
 * o botão leva à tela de entrada. Campos da aba, padrões de fábrica, disponibilidade e o e-mail. Sem I/O.
 */
export const SIGNUP_EMAIL_DEFAULTS = {
    signupEmailEnabled: true,
    signupEmailSubject: "Seu cadastro em {{app}} está confirmado",
    signupEmailBody: "Olá, {{nome}}.\n\nSua conta em {{app}} foi criada com o e-mail {{email}}. Para entrar, use o botão abaixo ou o link:\n\n{{link}}\n\nSe você não reconhece este cadastro, responda a este e-mail.",
    signupEmailButton: "Entrar",
};
export const SIGNUP_EMAIL_FIELDS = [
    {
        key: "signupEmailEnabled",
        label: "Confirmação de cadastro",
        description: "Ligada, toda conta nova (cadastro, primeiro login com Google ou criada pela administração com senha) recebe um e-mail confirmando o cadastro",
        kind: "boolean",
        defaultValue: SIGNUP_EMAIL_DEFAULTS.signupEmailEnabled,
    },
    { key: "signupEmailSubject", label: "Assunto do e-mail", description: "Variáveis: {{nome}}, {{email}} e {{app}}", kind: "text", defaultValue: SIGNUP_EMAIL_DEFAULTS.signupEmailSubject, required: true },
    {
        key: "signupEmailBody",
        label: "Corpo do e-mail",
        description: "Variáveis: {{nome}}, {{email}}, {{link}} (tela de entrada) e {{app}}. Linha em branco separa parágrafos",
        kind: "textarea",
        defaultValue: SIGNUP_EMAIL_DEFAULTS.signupEmailBody,
        required: true,
    },
    { key: "signupEmailButton", label: "Texto do botão", description: "Botão na cor primária do Tema que abre a tela de entrada. Vazio, o e-mail fica só com o link no texto", kind: "text", defaultValue: SIGNUP_EMAIL_DEFAULTS.signupEmailButton },
];
/** Campos de cada card da aba "Confirmação de cadastro". */
export const SIGNUP_EMAIL_CARDS = {
    confirmacao: ["signupEmailEnabled"],
    email: ["signupEmailSubject", "signupEmailBody", "signupEmailButton"],
};
const text = (value, fallback) => (typeof value === "string" && value.trim() ? value.trim() : fallback);
export function resolveSignupEmailValues(values) {
    const d = SIGNUP_EMAIL_DEFAULTS;
    return {
        signupEmailEnabled: values.signupEmailEnabled !== false,
        signupEmailSubject: text(values.signupEmailSubject, d.signupEmailSubject),
        signupEmailBody: text(values.signupEmailBody, d.signupEmailBody),
        signupEmailButton: typeof values.signupEmailButton === "string" ? values.signupEmailButton.trim() : d.signupEmailButton,
    };
}
export function signupEmailAvailability(input) {
    if (!input.enabled)
        return { available: false, reason: "disabled" };
    if (!input.smtpConfigured)
        return { available: false, reason: "smtp-missing" };
    return { available: true, reason: null };
}
export const SIGNUP_EMAIL_UNAVAILABLE_REASONS = {
    disabled: "A confirmação de cadastro está desligada em Integrações › Autenticação.",
    "smtp-missing": "A integração SMTP não tem host configurado: o e-mail de confirmação não seria enviado.",
};
export function renderSignupEmail(values, vars, brand) {
    const v = resolveSignupEmailValues(values);
    const { link, ...textVars } = vars;
    return renderBrandedEmail({ brand, subject: v.signupEmailSubject, body: v.signupEmailBody, buttonText: v.signupEmailButton, link, vars: textVars });
}
export function sampleSignupEmailVars(appName) {
    return { nome: "Maria Silva", email: "maria@exemplo.com", link: "https://exemplo.com/sign-in", app: appName || "o app" };
}
