"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { PASSWORD_RESET_MIN_LENGTH_DEFAULT, PASSWORD_RESET_TOKEN_INVALID_CODE, PASSWORD_RESET_UNAVAILABLE_CODE, PASSWORD_RESET_UNAVAILABLE_MESSAGE, passwordResetConfirmSchema, type PasswordResetConfirmInput, type PasswordResetTexts } from "../password-reset-shared"
import { useStepMotion } from "./ForgotPasswordForm"
import { postPasswordReset, resolveSlots, type PasswordResetApi, type PasswordResetSlots } from "./slots"

export const PASSWORD_RESET_CONFIRM_ERROR = "Não foi possível redefinir a senha. Tente novamente."
export const PASSWORD_RESET_VERIFY_ERROR = "Não foi possível conferir o link. Tente novamente."

export interface ResetPasswordFormProps {
    /** Token do link (`?token=`); sem ele, o link é inválido. */
    token: string | null
    texts: PasswordResetTexts
    passwordMinLength?: number
    api?: PasswordResetApi
    slots?: Partial<PasswordResetSlots>
    signInHref?: string
    forgotHref?: string
}

type Step = "checking" | "verify-error" | "invalid" | "form" | "done"

/**
 * Tela de nova senha: confere o link antes de mostrar o formulário (inválido ou expirado mostra "Pedir um novo link"),
 * redefine com o mesmo schema da rota e, no fim, leva à entrada. Link usado no meio do caminho cai no estado inválido.
 */
export function ResetPasswordForm({ token, texts, passwordMinLength = PASSWORD_RESET_MIN_LENGTH_DEFAULT, api, slots, signInHref = "/sign-in", forgotHref = "/forgot-password" }: ResetPasswordFormProps) {
    const ui = resolveSlots(slots)
    const motionProps = useStepMotion()
    const [step, setStep] = useState<Step>(token ? "checking" : "invalid")
    const [attempt, setAttempt] = useState(0)
    const [error, setError] = useState<string | null>(null)
    const schema = useMemo(() => passwordResetConfirmSchema(passwordMinLength), [passwordMinLength])
    const form = useForm<PasswordResetConfirmInput>({ resolver: zodResolver(schema), defaultValues: { token: token ?? "", senha: "", confirmarSenha: "" }, mode: "onTouched" })
    const submitting = form.formState.isSubmitting
    // O cliente HTTP pode chegar novo a cada render: a conferência do link não depende da identidade dele.
    const apiRef = useRef(api)
    useEffect(() => {
        apiRef.current = api
    })

    useEffect(() => {
        if (!token) return
        let cancelled = false
        void postPasswordReset<{ valid: boolean }>(apiRef.current, "verify", { token }).then((outcome) => {
            if (cancelled) return
            if (outcome.ok) setStep(outcome.data?.valid ? "form" : "invalid")
            else setStep(outcome.code === PASSWORD_RESET_UNAVAILABLE_CODE ? "invalid" : "verify-error")
        })
        return () => {
            cancelled = true
        }
    }, [token, attempt])

    const submit = form.handleSubmit(async (values) => {
        setError(null)
        const outcome = await postPasswordReset(api, "confirm", values)
        if (outcome.ok) setStep("done")
        else if (outcome.code === PASSWORD_RESET_TOKEN_INVALID_CODE) setStep("invalid")
        else setError(outcome.code === PASSWORD_RESET_UNAVAILABLE_CODE ? PASSWORD_RESET_UNAVAILABLE_MESSAGE : PASSWORD_RESET_CONFIRM_ERROR)
    })

    const retryVerify = () => {
        setStep("checking")
        setAttempt((value) => value + 1)
    }

    return (
        <ui.Frame testId="reset-password">
            <ui.Heading title={texts.formTitle} description={step === "form" ? texts.formDescription : undefined} />
            <AnimatePresence mode="wait" initial={false}>
                {step === "checking" && (
                    <motion.div key="checking" {...motionProps} data-testid="reset-password-checking">
                        <ui.Message tone="info">Conferindo o link…</ui.Message>
                    </motion.div>
                )}
                {step === "verify-error" && (
                    <motion.div key="verify-error" {...motionProps} className="flex flex-col items-start gap-4">
                        <ui.Message tone="error">{PASSWORD_RESET_VERIFY_ERROR}</ui.Message>
                        <button type="button" onClick={retryVerify} className="text-sm font-medium text-primary hover:underline focus-visible:underline focus-visible:outline-none">
                            Tentar novamente
                        </button>
                    </motion.div>
                )}
                {step === "invalid" && (
                    <motion.div key="invalid" {...motionProps} className="flex flex-col items-start gap-4" data-testid="reset-password-invalid">
                        <ui.Message tone="error">{texts.invalidMessage}</ui.Message>
                        <ui.BackLink href={forgotHref}>Pedir um novo link</ui.BackLink>
                    </motion.div>
                )}
                {step === "done" && (
                    <motion.div key="done" {...motionProps} className="flex flex-col items-start gap-4" data-testid="reset-password-done">
                        <ui.Message tone="success">{texts.successMessage}</ui.Message>
                        <ui.BackLink href={signInHref}>Ir para a entrada</ui.BackLink>
                    </motion.div>
                )}
                {step === "form" && (
                    <motion.form key="form" {...motionProps} onSubmit={submit} noValidate className="flex flex-col gap-4" aria-label={texts.formTitle}>
                        <ui.PasswordField id="reset-password-senha" label="Nova senha" placeholder="Nova senha" autoComplete="new-password" error={form.formState.errors.senha?.message} disabled={submitting} registration={form.register("senha")} />
                        <ui.PasswordField id="reset-password-confirmar" label="Confirme a nova senha" placeholder="Confirme a nova senha" autoComplete="new-password" error={form.formState.errors.confirmarSenha?.message} disabled={submitting} registration={form.register("confirmarSenha")} />
                        <ui.ErrorMessage message={error} />
                        <ui.SubmitButton loading={submitting}>{submitting ? "Salvando…" : "Redefinir senha"}</ui.SubmitButton>
                        <ui.BackLink href={signInHref}>Voltar para a entrada</ui.BackLink>
                    </motion.form>
                )}
            </AnimatePresence>
        </ui.Frame>
    )
}
