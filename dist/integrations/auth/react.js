"use client";
import { defineIntegrationClient } from "../../react/adapter.js";
import { AuthEditorForm } from "./editor/AuthEditorForm.js";
import { AUTH_INTEGRATION_ID } from "./index.js";
/**
 * Cliente da Autenticação: o editor em abas (Geral, Google e Esqueci minha senha) e os formulários públicos do "Esqueci
 * minha senha", com as peças do app por `slots`.
 */
export { AuthEditorForm } from "./editor/AuthEditorForm.js";
export { AuthMethodsCard, googleConfiguredInDraft } from "./editor/AuthMethodsCard.js";
export { GoogleTab } from "./editor/GoogleTab.js";
export { PasswordResetTab, passwordResetSmtpKey } from "./editor/PasswordResetTab.js";
export { ForgotPasswordForm, PASSWORD_RESET_REQUEST_ERROR } from "./public/ForgotPasswordForm.js";
export { ResetPasswordForm, PASSWORD_RESET_CONFIRM_ERROR, PASSWORD_RESET_VERIFY_ERROR } from "./public/ResetPasswordForm.js";
export { DEFAULT_PASSWORD_RESET_SLOTS } from "./public/slots.js";
/** Adaptador de cliente: o editor em abas da Autenticação. */
export function authClient() {
    return defineIntegrationClient({ id: AUTH_INTEGRATION_ID, editor: AuthEditorForm });
}
