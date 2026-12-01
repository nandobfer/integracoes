"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { INVITE_ROUTE_BASE, INVITE_TOKEN_INVALID_CODE, INVITE_UNAVAILABLE_CODE, INVITE_UNAVAILABLE_MESSAGE, inviteAcceptSchema } from "../invite-shared.js";
import { PASSWORD_RESET_MIN_LENGTH_DEFAULT } from "../password-reset-shared.js";
import { useStepMotion } from "./ForgotPasswordForm.js";
import { postAuthAction, resolveSlots } from "./slots.js";
export const INVITE_ACCEPT_ERROR = "Não foi possível definir a senha. Tente novamente.";
export const INVITE_VERIFY_ERROR = "Não foi possível conferir o convite. Tente novamente.";
/**
 * Tela do convite: confere o link antes de mostrar o formulário (inválido ou expirado mostra a mensagem configurada),
 * define a senha com o mesmo schema da rota e, no fim, leva à entrada. Link usado no meio do caminho cai no estado
 * inválido.
 */
export function AcceptInviteForm({ token, texts, passwordMinLength = PASSWORD_RESET_MIN_LENGTH_DEFAULT, api, slots, signInHref = "/sign-in" }) {
    const ui = resolveSlots(slots);
    const motionProps = useStepMotion();
    const [step, setStep] = useState(token ? "checking" : "invalid");
    const [attempt, setAttempt] = useState(0);
    const [error, setError] = useState(null);
    const schema = useMemo(() => inviteAcceptSchema(passwordMinLength), [passwordMinLength]);
    const form = useForm({ resolver: zodResolver(schema), defaultValues: { token: token ?? "", senha: "", confirmarSenha: "" }, mode: "onTouched" });
    const submitting = form.formState.isSubmitting;
    const apiRef = useRef(api);
    useEffect(() => {
        apiRef.current = api;
    });
    useEffect(() => {
        if (!token)
            return;
        let cancelled = false;
        void postAuthAction(apiRef.current, INVITE_ROUTE_BASE, "verify", { token }).then((outcome) => {
            if (cancelled)
                return;
            if (outcome.ok)
                setStep(outcome.data?.valid ? "form" : "invalid");
            else
                setStep(outcome.code === INVITE_UNAVAILABLE_CODE ? "invalid" : "verify-error");
        });
        return () => {
            cancelled = true;
        };
    }, [token, attempt]);
    const submit = form.handleSubmit(async (values) => {
        setError(null);
        const outcome = await postAuthAction(api, INVITE_ROUTE_BASE, "accept", values);
        if (outcome.ok)
            setStep("done");
        else if (outcome.code === INVITE_TOKEN_INVALID_CODE)
            setStep("invalid");
        else
            setError(outcome.code === INVITE_UNAVAILABLE_CODE ? INVITE_UNAVAILABLE_MESSAGE : INVITE_ACCEPT_ERROR);
    });
    const retryVerify = () => {
        setStep("checking");
        setAttempt((value) => value + 1);
    };
    return (_jsxs(ui.Frame, { testId: "accept-invite", children: [_jsx(ui.Heading, { title: texts.formTitle, description: step === "form" ? texts.formDescription : undefined }), _jsxs(AnimatePresence, { mode: "wait", initial: false, children: [step === "checking" && (_jsx(motion.div, { ...motionProps, "data-testid": "accept-invite-checking", children: _jsx(ui.Message, { tone: "info", children: "Conferindo o convite\u2026" }) }, "checking")), step === "verify-error" && (_jsxs(motion.div, { ...motionProps, className: "flex flex-col items-start gap-4", children: [_jsx(ui.Message, { tone: "error", children: INVITE_VERIFY_ERROR }), _jsx("button", { type: "button", onClick: retryVerify, className: "text-sm font-medium text-primary hover:underline focus-visible:underline focus-visible:outline-none", children: "Tentar novamente" })] }, "verify-error")), step === "invalid" && (_jsxs(motion.div, { ...motionProps, className: "flex flex-col items-start gap-4", "data-testid": "accept-invite-invalid", children: [_jsx(ui.Message, { tone: "error", children: texts.invalidMessage }), _jsx(ui.BackLink, { href: signInHref, children: "Ir para a entrada" })] }, "invalid")), step === "done" && (_jsxs(motion.div, { ...motionProps, className: "flex flex-col items-start gap-4", "data-testid": "accept-invite-done", children: [_jsx(ui.Message, { tone: "success", children: texts.successMessage }), _jsx(ui.BackLink, { href: signInHref, children: "Ir para a entrada" })] }, "done")), step === "form" && (_jsxs(motion.form, { ...motionProps, onSubmit: submit, noValidate: true, className: "flex flex-col gap-4", "aria-label": texts.formTitle, children: [_jsx(ui.PasswordField, { id: "accept-invite-senha", label: "Senha", placeholder: "Senha", autoComplete: "new-password", error: form.formState.errors.senha?.message, disabled: submitting, registration: form.register("senha") }), _jsx(ui.PasswordField, { id: "accept-invite-confirmar", label: "Confirme a senha", placeholder: "Confirme a senha", autoComplete: "new-password", error: form.formState.errors.confirmarSenha?.message, disabled: submitting, registration: form.register("confirmarSenha") }), _jsx(ui.ErrorMessage, { message: error }), _jsx(ui.SubmitButton, { loading: submitting, children: submitting ? "Salvando…" : "Definir senha" })] }, "form"))] })] }));
}
