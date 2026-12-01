"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from "../../../react/ui/button.js";
import { Input } from "../../../react/ui/input.js";
import { Label } from "../../../react/ui/label.js";
import { PASSWORD_RESET_ROUTE_BASE } from "../password-reset-shared.js";
function DefaultField({ id, label, autoComplete, placeholder, error, disabled, registration, type }) {
    return (_jsxs("div", { className: "flex flex-col gap-1.5", children: [_jsx(Label, { htmlFor: id, children: label }), _jsx(Input, { id: id, type: type, autoComplete: autoComplete, placeholder: placeholder, disabled: disabled, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-error` : undefined, ...registration }), error && (_jsx("p", { id: `${id}-error`, className: "text-sm text-destructive", children: error }))] }));
}
export const DEFAULT_PASSWORD_RESET_SLOTS = {
    Frame: ({ children, testId }) => (_jsx("div", { className: "mx-auto flex w-full max-w-md flex-col gap-6 rounded-xl border bg-card p-6 shadow-sm", "data-testid": testId, children: children })),
    Heading: ({ title, description }) => (_jsxs("div", { className: "space-y-2", children: [_jsx("h1", { className: "text-2xl font-bold tracking-tight", children: title }), description && _jsx("p", { className: "text-sm text-muted-foreground", children: description })] })),
    EmailField: (props) => _jsx(DefaultField, { ...props, type: "email" }),
    PasswordField: (props) => _jsx(DefaultField, { ...props, type: "password" }),
    SubmitButton: ({ children, loading }) => (_jsx(Button, { type: "submit", disabled: loading, className: "w-full", children: children })),
    ErrorMessage: ({ message }) => message ? (_jsx("p", { role: "alert", className: "text-sm text-destructive", children: message })) : null,
    Message: ({ tone, children }) => (_jsx("p", { role: "status", className: tone === "error" ? "text-sm text-destructive" : tone === "success" ? "text-sm text-emerald-700 dark:text-emerald-400" : "text-sm text-muted-foreground", children: children })),
    BackLink: ({ href, children }) => (_jsx("a", { href: href, className: "text-sm font-medium text-primary hover:underline", children: children })),
};
export function resolveSlots(slots) {
    return { ...DEFAULT_PASSWORD_RESET_SLOTS, ...slots };
}
const fetchApi = {
    async post(url, body) {
        const res = await fetch(`/api${url}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = (await res.json().catch(() => ({})));
        if (!res.ok)
            throw Object.assign(new Error(`HTTP ${res.status}`), { response: { status: res.status, data } });
        return { data };
    },
};
/** Chama uma rota do fluxo e normaliza a resposta (`{ success, data }`) e o erro (axios ou `fetch`). */
export async function postPasswordReset(api, action, body) {
    return postAuthAction(api, PASSWORD_RESET_ROUTE_BASE, action, body);
}
/** Chama uma rota pública da Autenticação (`/integrations/<base>/<ação>`) e normaliza a resposta e o erro. */
export async function postAuthAction(api, base, action, body) {
    try {
        const res = await (api ?? fetchApi).post(`/integrations/${base}/${action}`, body);
        return { ok: true, data: res.data.data };
    }
    catch (error) {
        const response = error?.response;
        return { ok: false, status: response?.status, code: typeof response?.data?.code === "string" ? response.data.code : undefined };
    }
}
