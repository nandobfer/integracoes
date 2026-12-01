"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { INVITE_ROUTE_BASE, INVITE_TOKEN_INVALID_CODE, INVITE_UNAVAILABLE_CODE, INVITE_UNAVAILABLE_MESSAGE, inviteAcceptSchema, type InviteAcceptInput, type InviteTexts } from "../invite-shared"
import { PASSWORD_RESET_MIN_LENGTH_DEFAULT } from "../password-reset-shared"
import { useStepMotion } from "./ForgotPasswordForm"
import { postAuthAction, resolveSlots, type PasswordResetApi, type PasswordResetSlots } from "./slots"

export const INVITE_ACCEPT_ERROR = "Não foi possível definir a senha. Tente novamente."
export const INVITE_VERIFY_ERROR = "Não foi possível conferir o convite. Tente novamente."

export interface AcceptInviteFormProps {
    /** Token do link (`?token=`); sem ele, o convite é inválido. */
    token: string | null
    texts: InviteTexts
    passwordMinLength?: number
    api?: PasswordResetApi
    /** As mesmas peças do "Esqueci minha senha". */
    slots?: Partial<PasswordResetSlots>
    signInHref?: string
}

type Step = "checking" | "verify-error" | "invalid" | "form" | "done"

/**
 * Tela do convite: confere o link antes de mostrar o formulário (inválido ou expirado mostra a mensagem configurada),
 * define a senha com o mesmo schema da rota e, no fim, leva à entrada. Link usado no meio do caminho cai no estado
 * inválido.
 */
export function AcceptInviteForm({ token, texts, passwordMinLength = PASSWORD_RESET_MIN_LENGTH_DEFAULT, api, slots, signInHref = "/sign-in" }: AcceptInviteFormProps) {
    const ui = resolveSlots(slots)
    const motionProps = useStepMotion()
    const [step, setStep] = useState<Step>(token ? "checking" : "invalid")
    const [attempt, setAttempt] = useState(0)
    const [error, setError] = useState<string | null>(null)
    const schema = useMemo(() => inviteAcceptSchema(passwordMinLength), [passwordMinLength])
    const form = useForm<InviteAcceptInput>({ resolver: zodResolver(schema), defaultValues: { token: token ?? "", senha: "", confirmarSenha: "" }, mode: "onTouched" })
    const submitting = form.formState.isSubmitting
    const apiRef = useRef(api)
    useEffect(() => {
        apiRef.current = api
    })

    useEffect(() => {
        if (!token) return
        let cancelled = false
        void postAuthAction<{ valid: boolean }>(apiRef.current, INVITE_ROUTE_BASE, "verify", { token }).then((outcome) => {
            if (cancelled) return
            if (outcome.ok) setStep(outcome.data?.valid ? "form" : "invalid")
            else setStep(outcome.code === INVITE_UNAVAILABLE_CODE ? "invalid" : "verify-error")
        })
        return () => {
            cancelled = true
        }
    }, [token, attempt])

    const submit = form.handleSubmit(async (values) => {
        setError(null)
        const outcome = await postAuthAction(api, INVITE_ROUTE_BASE, "accept", values)
        if (outcome.ok) setStep("done")
        else if (outcome.code === INVITE_TOKEN_INVALID_CODE) setStep("invalid")
        else setError(outcome.code === INVITE_UNAVAILABLE_CODE ? INVITE_UNAVAILABLE_MESSAGE : INVITE_ACCEPT_ERROR)
    })

    const retryVerify = () => {
        setStep("checking")
        setAttempt((value) => value + 1)
    }

    return (
        <ui.Frame testId="accept-invite">
            <ui.Heading title={texts.formTitle} description={step === "form" ? texts.formDescription : undefined} />
            <AnimatePresence mode="wait" initial={false}>
                {step === "checking" && (
                    <motion.div key="checking" {...motionProps} data-testid="accept-invite-checking">
                        <ui.Message tone="info">Conferindo o convite…</ui.Message>
                    </motion.div>
                )}
                {step === "verify-error" && (
                    <motion.div key="verify-error" {...motionProps} className="flex flex-col items-start gap-4">
                        <ui.Message tone="error">{INVITE_VERIFY_ERROR}</ui.Message>
                        <button type="button" onClick={retryVerify} className="text-sm font-medium text-primary hover:underline focus-visible:underline focus-visible:outline-none">
                            Tentar novamente
                        </button>
                    </motion.div>
                )}
                {step === "invalid" && (
                    <motion.div key="invalid" {...motionProps} className="flex flex-col items-start gap-4" data-testid="accept-invite-invalid">
                        <ui.Message tone="error">{texts.invalidMessage}</ui.Message>
                        <ui.BackLink href={signInHref}>Ir para a entrada</ui.BackLink>
                    </motion.div>
                )}
                {step === "done" && (
                    <motion.div key="done" {...motionProps} className="flex flex-col items-start gap-4" data-testid="accept-invite-done">
                        <ui.Message tone="success">{texts.successMessage}</ui.Message>
                        <ui.BackLink href={signInHref}>Ir para a entrada</ui.BackLink>
                    </motion.div>
                )}
                {step === "form" && (
                    <motion.form key="form" {...motionProps} onSubmit={submit} noValidate className="flex flex-col gap-4" aria-label={texts.formTitle}>
                        <ui.PasswordField id="accept-invite-senha" label="Senha" placeholder="Senha" autoComplete="new-password" error={form.formState.errors.senha?.message} disabled={submitting} registration={form.register("senha")} />
                        <ui.PasswordField id="accept-invite-confirmar" label="Confirme a senha" placeholder="Confirme a senha" autoComplete="new-password" error={form.formState.errors.confirmarSenha?.message} disabled={submitting} registration={form.register("confirmarSenha")} />
                        <ui.ErrorMessage message={error} />
                        <ui.SubmitButton loading={submitting}>{submitting ? "Salvando…" : "Definir senha"}</ui.SubmitButton>
                    </motion.form>
                )}
            </AnimatePresence>
        </ui.Frame>
    )
}
