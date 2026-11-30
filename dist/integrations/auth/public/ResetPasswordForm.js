"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PASSWORD_RESET_MIN_LENGTH_DEFAULT, PASSWORD_RESET_TOKEN_INVALID_CODE, PASSWORD_RESET_UNAVAILABLE_CODE, PASSWORD_RESET_UNAVAILABLE_MESSAGE, passwordResetConfirmSchema } from "../password-reset-shared.js";
import { useStepMotion } from "./ForgotPasswordForm.js";
import { postPasswordReset, resolveSlots } from "./slots.js";
export const PASSWORD_RESET_CONFIRM_ERROR = "Não foi possível redefinir a senha. Tente novamente.";
export const PASSWORD_RESET_VERIFY_ERROR = "Não foi possível conferir o link. Tente novamente.";
/**
 * Tela de nova senha: confere o link antes de mostrar o formulário (inválido ou expirado mostra "Pedir um novo link"),
 * redefine com o mesmo schema da rota e, no fim, leva à entrada. Link usado no meio do caminho cai no estado inválido.
 */
export function ResetPasswordForm({ token, texts, passwordMinLength = PASSWORD_RESET_MIN_LENGTH_DEFAULT, api, slots, signInHref = "/sign-in", forgotHref = "/forgot-password" }) {
    const ui = resolveSlots(slots);
    const motionProps = useStepMotion();
    const [step, setStep] = useState(token ? "checking" : "invalid");
    const [attempt, setAttempt] = useState(0);
    const [error, setError] = useState(null);
    const schema = useMemo(() => passwordResetConfirmSchema(passwordMinLength), [passwordMinLength]);
    const form = useForm({ resolver: zodResolver(schema), defaultValues: { token: token ?? "", senha: "", confirmarSenha: "" }, mode: "onTouched" });
    const submitting = form.formState.isSubmitting;
    // O cliente HTTP pode chegar novo a cada render: a conferência do link não depende da identidade dele.
    const apiRef = useRef(api);
    useEffect(() => {
        apiRef.current = api;
    });
    useEffect(() => {
        if (!token)
            return;
        let cancelled = false;
        void postPasswordReset(apiRef.current, "verify", { token }).then((outcome) => {
            if (cancelled)
                return;
            if (outcome.ok)
                setStep(outcome.data?.valid ? "form" : "invalid");
            else
                setStep(outcome.code === PASSWORD_RESET_UNAVAILABLE_CODE ? "invalid" : "verify-error");
        });
        return () => {
            cancelled = true;
        };
    }, [token, attempt]);
    const submit = form.handleSubmit(async (values) => {
        setError(null);
        const outcome = await postPasswordReset(api, "confirm", values);
        if (outcome.ok)
            setStep("done");
        else if (outcome.code === PASSWORD_RESET_TOKEN_INVALID_CODE)
            setStep("invalid");
        else
            setError(outcome.code === PASSWORD_RESET_UNAVAILABLE_CODE ? PASSWORD_RESET_UNAVAILABLE_MESSAGE : PASSWORD_RESET_CONFIRM_ERROR);
    });
    const retryVerify = () => {
        setStep("checking");
        setAttempt((value) => value + 1);
    };
    return (_jsxs(ui.Frame, { testId: "reset-password", children: [_jsx(ui.Heading, { title: texts.formTitle, description: step === "form" ? texts.formDescription : undefined }), _jsxs(AnimatePresence, { mode: "wait", initial: false, children: [step === "checking" && (_jsx(motion.div, { ...motionProps, "data-testid": "reset-password-checking", children: _jsx(ui.Message, { tone: "info", children: "Conferindo o link\u2026" }) }, "checking")), step === "verify-error" && (_jsxs(motion.div, { ...motionProps, className: "flex flex-col items-start gap-4", children: [_jsx(ui.Message, { tone: "error", children: PASSWORD_RESET_VERIFY_ERROR }), _jsx("button", { type: "button", onClick: retryVerify, className: "text-sm font-medium text-primary hover:underline focus-visible:underline focus-visible:outline-none", children: "Tentar novamente" })] }, "verify-error")), step === "invalid" && (_jsxs(motion.div, { ...motionProps, className: "flex flex-col items-start gap-4", "data-testid": "reset-password-invalid", children: [_jsx(ui.Message, { tone: "error", children: texts.invalidMessage }), _jsx(ui.BackLink, { href: forgotHref, children: "Pedir um novo link" })] }, "invalid")), step === "done" && (_jsxs(motion.div, { ...motionProps, className: "flex flex-col items-start gap-4", "data-testid": "reset-password-done", children: [_jsx(ui.Message, { tone: "success", children: texts.successMessage }), _jsx(ui.BackLink, { href: signInHref, children: "Ir para a entrada" })] }, "done")), step === "form" && (_jsxs(motion.form, { ...motionProps, onSubmit: submit, noValidate: true, className: "flex flex-col gap-4", "aria-label": texts.formTitle, children: [_jsx(ui.PasswordField, { id: "reset-password-senha", label: "Nova senha", placeholder: "Nova senha", autoComplete: "new-password", error: form.formState.errors.senha?.message, disabled: submitting, registration: form.register("senha") }), _jsx(ui.PasswordField, { id: "reset-password-confirmar", label: "Confirme a nova senha", placeholder: "Confirme a nova senha", autoComplete: "new-password", error: form.formState.errors.confirmarSenha?.message, disabled: submitting, registration: form.register("confirmarSenha") }), _jsx(ui.ErrorMessage, { message: error }), _jsx(ui.SubmitButton, { loading: submitting, children: submitting ? "Salvando…" : "Redefinir senha" }), _jsx(ui.BackLink, { href: signInHref, children: "Voltar para a entrada" })] }, "form"))] })] }));
}
