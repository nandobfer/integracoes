"use client"

import { defineIntegrationClient, type IntegrationClientAdapter } from "../../react/adapter"
import { AuthEditorForm } from "./editor/AuthEditorForm"
import { AUTH_INTEGRATION_ID } from "./index"

/**
 * Cliente da Autenticação: o editor em abas (Geral, Google, Esqueci minha senha, Convite por e-mail e Confirmação de
 * cadastro) e os formulários públicos do "Esqueci minha senha" e do convite, com as peças do app por `slots`.
 */

export { AuthEditorForm } from "./editor/AuthEditorForm"
export { AuthMethodsCard, googleConfiguredInDraft } from "./editor/AuthMethodsCard"
export { GoogleTab } from "./editor/GoogleTab"
export { PasswordResetTab, passwordResetSmtpKey } from "./editor/PasswordResetTab"
export { ForgotPasswordForm, PASSWORD_RESET_REQUEST_ERROR, type ForgotPasswordFormProps } from "./public/ForgotPasswordForm"
export { ResetPasswordForm, PASSWORD_RESET_CONFIRM_ERROR, PASSWORD_RESET_VERIFY_ERROR, type ResetPasswordFormProps } from "./public/ResetPasswordForm"
export { DEFAULT_PASSWORD_RESET_SLOTS, type PasswordResetApi, type PasswordResetFieldProps, type PasswordResetSlots } from "./public/slots"
export { InviteTab, SignupEmailTab, authEmailsStatusKey } from "./editor/AuthEmailTabs"
export { AcceptInviteForm, INVITE_ACCEPT_ERROR, INVITE_VERIFY_ERROR, type AcceptInviteFormProps } from "./public/AcceptInviteForm"

/** Adaptador de cliente: o editor em abas da Autenticação. */
export function authClient(): IntegrationClientAdapter {
    return defineIntegrationClient({ id: AUTH_INTEGRATION_ID, editor: AuthEditorForm })
}
