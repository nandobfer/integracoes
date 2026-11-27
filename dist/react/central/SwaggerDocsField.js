"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { BookOpen, Compass, Lock } from "lucide-react";
import { Button } from "../ui/button.js";
import { Input } from "../ui/input.js";
import { Label } from "../ui/label.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip.js";
import { cn } from "../lib/utils.js";
import { SWAGGER_URL_DESCRIPTION } from "../../index.js";
export const MANAGED_SWAGGER_DESCRIPTION = "Gerada e servida pelo próprio app a partir do código; não pode ser alterada. Entregue a terceiros a página /api/docs.";
/** Motivo de o botão Explorar estar desabilitado, ou `null` quando pode explorar. */
export function exploreBlockedReason({ savedUrl, dirty, canExplore, }) {
    if (!canExplore)
        return "Sem permissão para explorar a API desta integração";
    if (!savedUrl)
        return "Cadastre e salve a URL da documentação para explorar";
    if (dirty)
        return "Salve ou desfaça as alterações para explorar";
    return null;
}
/** Campo "Documentação Swagger (OpenAPI)" com o botão Explorar. */
export function SwaggerDocsField({ value, onChange, savedUrl, dirty, canExplore, disabled, managed, onExplore }) {
    const blocked = exploreBlockedReason({ savedUrl, dirty, canExplore });
    const button = (_jsxs(Button, { type: "button", variant: "outline", onClick: onExplore, disabled: blocked !== null, className: "shrink-0", children: [_jsx(Compass, { className: "mr-2 h-4 w-4" }), " Explorar"] }));
    return (_jsxs("div", { className: "space-y-1.5", children: [_jsxs(Label, { htmlFor: "field-swagger-url", className: "flex items-center gap-1.5", children: [_jsx(BookOpen, { className: "h-3.5 w-3.5 text-primary" }), " Documenta\u00E7\u00E3o Swagger (OpenAPI)", managed && _jsx(Lock, { className: "h-3 w-3 text-muted-foreground", "aria-label": "Gerenciada pelo app" })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Input, { id: "field-swagger-url", value: value, onChange: (event) => onChange(event.target.value), placeholder: "https://servico.exemplo.com/openapi.json", disabled: disabled, readOnly: managed, className: cn("font-mono text-xs", managed && "bg-muted text-muted-foreground") }), blocked ? (_jsx(TooltipProvider, { children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx("span", { tabIndex: 0, children: button }) }), _jsx(TooltipContent, { children: blocked })] }) })) : (button)] }), _jsx("p", { className: "text-xs text-muted-foreground", children: managed ? MANAGED_SWAGGER_DESCRIPTION : SWAGGER_URL_DESCRIPTION })] }));
}
