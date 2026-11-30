"use client"

import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { PASSWORD_RESET_UNAVAILABLE_CODE, PASSWORD_RESET_UNAVAILABLE_MESSAGE, passwordResetRequestSchema, type PasswordResetRequestInput, type PasswordResetTexts } from "../password-reset-shared"
import { postPasswordReset, resolveSlots, type PasswordResetApi, type PasswordResetSlots } from "./slots"

export const PASSWORD_RESET_REQUEST_ERROR = "Não foi possível enviar o pedido. Tente novamente."

export interface ForgotPasswordFormProps {
    texts: PasswordResetTexts
    api?: PasswordResetApi
    slots?: Partial<PasswordResetSlots>
    /** Tela de entrada (padrão `/sign-in`). */
    signInHref?: string
}

/** Troca de estado (formulário ↔ pedido enviado), curta e sem movimento com movimento reduzido. */
export function useStepMotion() {
    const reduced = useReducedMotion()
    return reduced
        ? { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 1 }, transition: { duration: 0 } }
        : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.2, ease: "easeOut" as const } }
}

/**
 * Tela "Esqueci minha senha": pede o e-mail e mostra sempre a mesma mensagem depois do pedido (cadastrado ou não). O
 * schema é o mesmo da rota. Erro de rede ou do servidor mostra a mensagem e permite tentar de novo.
 */
export function ForgotPasswordForm({ texts, api, slots, signInHref = "/sign-in" }: ForgotPasswordFormProps) {
    const ui = resolveSlots(slots)
    const step = useStepMotion()
    const [sent, setSent] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const form = useForm<PasswordResetRequestInput>({ resolver: zodResolver(passwordResetRequestSchema), defaultValues: { email: "" }, mode: "onTouched" })
    const submitting = form.formState.isSubmitting

    const submit = form.handleSubmit(async (values) => {
        setError(null)
        const outcome = await postPasswordReset(api, "request", values)
        if (outcome.ok) setSent(true)
        else setError(outcome.code === PASSWORD_RESET_UNAVAILABLE_CODE ? PASSWORD_RESET_UNAVAILABLE_MESSAGE : PASSWORD_RESET_REQUEST_ERROR)
    })

    return (
        <ui.Frame testId="forgot-password">
            <ui.Heading title={texts.requestTitle} description={sent ? undefined : texts.requestDescription} />
            <AnimatePresence mode="wait" initial={false}>
                {sent ? (
                    <motion.div key="sent" {...step} className="flex flex-col items-start gap-4" data-testid="forgot-password-sent">
                        <ui.Message tone="success">{texts.sentMessage}</ui.Message>
                        <ui.BackLink href={signInHref}>Voltar para a entrada</ui.BackLink>
                    </motion.div>
                ) : (
                    <motion.form key="form" {...step} onSubmit={submit} noValidate className="flex flex-col gap-4" aria-label={texts.requestTitle}>
                        <ui.EmailField id="forgot-password-email" label="E-mail" placeholder="E-mail" autoComplete="email" error={form.formState.errors.email?.message} disabled={submitting} registration={form.register("email")} />
                        <ui.ErrorMessage message={error} />
                        <ui.SubmitButton loading={submitting}>{submitting ? "Enviando…" : "Enviar link"}</ui.SubmitButton>
                        <ui.BackLink href={signInHref}>Voltar para a entrada</ui.BackLink>
                    </motion.form>
                )}
            </AnimatePresence>
        </ui.Frame>
    )
}
