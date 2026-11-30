"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PASSWORD_RESET_UNAVAILABLE_CODE, PASSWORD_RESET_UNAVAILABLE_MESSAGE, passwordResetRequestSchema } from "../password-reset-shared.js";
import { postPasswordReset, resolveSlots } from "./slots.js";
export const PASSWORD_RESET_REQUEST_ERROR = "Não foi possível enviar o pedido. Tente novamente.";
/** Troca de estado (formulário ↔ pedido enviado), curta e sem movimento com movimento reduzido. */
export function useStepMotion() {
    const reduced = useReducedMotion();
    return reduced
        ? { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 1 }, transition: { duration: 0 } }
        : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.2, ease: "easeOut" } };
}
/**
 * Tela "Esqueci minha senha": pede o e-mail e mostra sempre a mesma mensagem depois do pedido (cadastrado ou não). O
 * schema é o mesmo da rota. Erro de rede ou do servidor mostra a mensagem e permite tentar de novo.
 */
export function ForgotPasswordForm({ texts, api, slots, signInHref = "/sign-in" }) {
    const ui = resolveSlots(slots);
    const step = useStepMotion();
    const [sent, setSent] = useState(false);
    const [error, setError] = useState(null);
    const form = useForm({ resolver: zodResolver(passwordResetRequestSchema), defaultValues: { email: "" }, mode: "onTouched" });
    const submitting = form.formState.isSubmitting;
    const submit = form.handleSubmit(async (values) => {
        setError(null);
        const outcome = await postPasswordReset(api, "request", values);
        if (outcome.ok)
            setSent(true);
        else
            setError(outcome.code === PASSWORD_RESET_UNAVAILABLE_CODE ? PASSWORD_RESET_UNAVAILABLE_MESSAGE : PASSWORD_RESET_REQUEST_ERROR);
    });
    return (_jsxs(ui.Frame, { testId: "forgot-password", children: [_jsx(ui.Heading, { title: texts.requestTitle, description: sent ? undefined : texts.requestDescription }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: sent ? (_jsxs(motion.div, { ...step, className: "flex flex-col items-start gap-4", "data-testid": "forgot-password-sent", children: [_jsx(ui.Message, { tone: "success", children: texts.sentMessage }), _jsx(ui.BackLink, { href: signInHref, children: "Voltar para a entrada" })] }, "sent")) : (_jsxs(motion.form, { ...step, onSubmit: submit, noValidate: true, className: "flex flex-col gap-4", "aria-label": texts.requestTitle, children: [_jsx(ui.EmailField, { id: "forgot-password-email", label: "E-mail", placeholder: "E-mail", autoComplete: "email", error: form.formState.errors.email?.message, disabled: submitting, registration: form.register("email") }), _jsx(ui.ErrorMessage, { message: error }), _jsx(ui.SubmitButton, { loading: submitting, children: submitting ? "Enviando…" : "Enviar link" }), _jsx(ui.BackLink, { href: signInHref, children: "Voltar para a entrada" })] }, "form")) })] }));
}
