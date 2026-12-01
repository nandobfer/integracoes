"use client"

import type { ComponentType, ReactNode } from "react"
import type { UseFormRegisterReturn } from "react-hook-form"
import { Button } from "../../../react/ui/button"
import { Input } from "../../../react/ui/input"
import { Label } from "../../../react/ui/label"
import { PASSWORD_RESET_ROUTE_BASE } from "../password-reset-shared"

/**
 * Peças das telas públicas do "Esqueci minha senha". O app troca qualquer uma pelas do seu design system (moldura,
 * título, campos, botão, mensagens); sem troca, valem as da biblioteca.
 */

export interface PasswordResetFieldProps {
    id: string
    label: string
    autoComplete: string
    placeholder?: string
    error?: string
    disabled?: boolean
    /** `register(...)` do react-hook-form: espalhe no `<input>`. */
    registration: UseFormRegisterReturn
}

export interface PasswordResetSlots {
    Frame: ComponentType<{ children: ReactNode; testId: string }>
    Heading: ComponentType<{ title: string; description?: string }>
    EmailField: ComponentType<PasswordResetFieldProps>
    PasswordField: ComponentType<PasswordResetFieldProps>
    SubmitButton: ComponentType<{ children: ReactNode; loading: boolean }>
    /** Erro do formulário (vazio não desenha nada). */
    ErrorMessage: ComponentType<{ message: string | null }>
    /** Mensagem de estado (pedido enviado, senha redefinida, link inválido). */
    Message: ComponentType<{ tone: "success" | "info" | "error"; children: ReactNode }>
    BackLink: ComponentType<{ href: string; children: ReactNode }>
}

/** Cliente HTTP do app (o axios do projeto com `baseURL: "/api"` serve). Sem ele, `fetch` em `/api`. */
export interface PasswordResetApi {
    post<T>(url: string, body: unknown): Promise<{ data: T }>
}

function DefaultField({ id, label, autoComplete, placeholder, error, disabled, registration, type }: PasswordResetFieldProps & { type: string }) {
    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={id}>{label}</Label>
            <Input id={id} type={type} autoComplete={autoComplete} placeholder={placeholder} disabled={disabled} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...registration} />
            {error && (
                <p id={`${id}-error`} className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </div>
    )
}

export const DEFAULT_PASSWORD_RESET_SLOTS: PasswordResetSlots = {
    Frame: ({ children, testId }) => (
        <div className="mx-auto flex w-full max-w-md flex-col gap-6 rounded-xl border bg-card p-6 shadow-sm" data-testid={testId}>
            {children}
        </div>
    ),
    Heading: ({ title, description }) => (
        <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
    ),
    EmailField: (props) => <DefaultField {...props} type="email" />,
    PasswordField: (props) => <DefaultField {...props} type="password" />,
    SubmitButton: ({ children, loading }) => (
        <Button type="submit" disabled={loading} className="w-full">
            {children}
        </Button>
    ),
    ErrorMessage: ({ message }) =>
        message ? (
            <p role="alert" className="text-sm text-destructive">
                {message}
            </p>
        ) : null,
    Message: ({ tone, children }) => (
        <p role="status" className={tone === "error" ? "text-sm text-destructive" : tone === "success" ? "text-sm text-emerald-700 dark:text-emerald-400" : "text-sm text-muted-foreground"}>
            {children}
        </p>
    ),
    BackLink: ({ href, children }) => (
        <a href={href} className="text-sm font-medium text-primary hover:underline">
            {children}
        </a>
    ),
}

export function resolveSlots(slots: Partial<PasswordResetSlots> | undefined): PasswordResetSlots {
    return { ...DEFAULT_PASSWORD_RESET_SLOTS, ...slots }
}

const fetchApi: PasswordResetApi = {
    async post<T>(url: string, body: unknown) {
        const res = await fetch(`/api${url}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        const data = (await res.json().catch(() => ({}))) as T
        if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { response: { status: res.status, data } })
        return { data }
    },
}

export interface PostOutcome<T> {
    ok: boolean
    data?: T
    status?: number
    code?: string
}

/** Chama uma rota do fluxo e normaliza a resposta (`{ success, data }`) e o erro (axios ou `fetch`). */
export async function postPasswordReset<T>(api: PasswordResetApi | undefined, action: string, body: unknown): Promise<PostOutcome<T>> {
    return postAuthAction<T>(api, PASSWORD_RESET_ROUTE_BASE, action, body)
}

/** Chama uma rota pública da Autenticação (`/integrations/<base>/<ação>`) e normaliza a resposta e o erro. */
export async function postAuthAction<T>(api: PasswordResetApi | undefined, base: string, action: string, body: unknown): Promise<PostOutcome<T>> {
    try {
        const res = await (api ?? fetchApi).post<{ success: boolean; data: T }>(`/integrations/${base}/${action}`, body)
        return { ok: true, data: res.data.data }
    } catch (error) {
        const response = (error as { response?: { status?: number; data?: { code?: unknown } } } | null)?.response
        return { ok: false, status: response?.status, code: typeof response?.data?.code === "string" ? response.data.code : undefined }
    }
}
