import type { ComponentType, ReactNode } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
/**
 * Peças das telas públicas do "Esqueci minha senha". O app troca qualquer uma pelas do seu design system (moldura,
 * título, campos, botão, mensagens); sem troca, valem as da biblioteca.
 */
export interface PasswordResetFieldProps {
    id: string;
    label: string;
    autoComplete: string;
    placeholder?: string;
    error?: string;
    disabled?: boolean;
    /** `register(...)` do react-hook-form: espalhe no `<input>`. */
    registration: UseFormRegisterReturn;
}
export interface PasswordResetSlots {
    Frame: ComponentType<{
        children: ReactNode;
        testId: string;
    }>;
    Heading: ComponentType<{
        title: string;
        description?: string;
    }>;
    EmailField: ComponentType<PasswordResetFieldProps>;
    PasswordField: ComponentType<PasswordResetFieldProps>;
    SubmitButton: ComponentType<{
        children: ReactNode;
        loading: boolean;
    }>;
    /** Erro do formulário (vazio não desenha nada). */
    ErrorMessage: ComponentType<{
        message: string | null;
    }>;
    /** Mensagem de estado (pedido enviado, senha redefinida, link inválido). */
    Message: ComponentType<{
        tone: "success" | "info" | "error";
        children: ReactNode;
    }>;
    BackLink: ComponentType<{
        href: string;
        children: ReactNode;
    }>;
}
/** Cliente HTTP do app (o axios do projeto com `baseURL: "/api"` serve). Sem ele, `fetch` em `/api`. */
export interface PasswordResetApi {
    post<T>(url: string, body: unknown): Promise<{
        data: T;
    }>;
}
export declare const DEFAULT_PASSWORD_RESET_SLOTS: PasswordResetSlots;
export declare function resolveSlots(slots: Partial<PasswordResetSlots> | undefined): PasswordResetSlots;
export interface PostOutcome<T> {
    ok: boolean;
    data?: T;
    status?: number;
    code?: string;
}
/** Chama uma rota do fluxo e normaliza a resposta (`{ success, data }`) e o erro (axios ou `fetch`). */
export declare function postPasswordReset<T>(api: PasswordResetApi | undefined, action: string, body: unknown): Promise<PostOutcome<T>>;
/** Chama uma rota pública da Autenticação (`/integrations/<base>/<ação>`) e normaliza a resposta e o erro. */
export declare function postAuthAction<T>(api: PasswordResetApi | undefined, base: string, action: string, body: unknown): Promise<PostOutcome<T>>;
