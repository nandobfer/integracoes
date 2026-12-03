"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Controller, useWatch } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import { Field } from "../../../../../../react/ui/field.js";
import { Input } from "../../../../../../react/ui/input.js";
import { Label } from "../../../../../../react/ui/label.js";
import { Switch } from "../../../../../../react/ui/switch.js";
import { Textarea } from "../../../../../../react/ui/textarea.js";
/**
 * Seção "Corpo da requisição" do provedor customizado (OPE-251): o identificador do usuário final (o app decide quem é;
 * vai só o SHA-256) e os parâmetros extras em JSON, mesclados no corpo de toda geração.
 */
export function CustomProviderRequestFields({ control, register, errors }) {
    const enabled = useWatch({ control, name: "endUserId.enabled" }) === true;
    return (_jsxs("div", { className: "space-y-3", "data-slot": "custom-provider-request", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold", children: "Corpo da requisi\u00E7\u00E3o" }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Campos extras enviados em toda gera\u00E7\u00E3o deste provedor (o \u201CTestar conex\u00E3o\u201D continua s\u00F3 com GET /models)." })] }), _jsx(Controller, { control: control, name: "endUserId.enabled", render: ({ field }) => (_jsxs("div", { className: "space-y-1.5", children: [_jsx(Label, { htmlFor: "custom-provider-end-user", children: "Enviar identificador do usu\u00E1rio final" }), _jsxs("div", { className: "flex min-h-10 items-center gap-3", children: [_jsx(Switch, { id: "custom-provider-end-user", checked: field.value === true, onCheckedChange: field.onChange }), _jsx("span", { className: "text-xs text-muted-foreground", children: "Um valor est\u00E1vel por usu\u00E1rio final, sempre em hash SHA-256 (nunca o id, e-mail ou nome). Quem \u00E9 o usu\u00E1rio final \u00E9 decidido pelo app." })] })] })) }), _jsx(AnimatePresence, { initial: false, children: enabled && (_jsx(motion.div, { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.18 }, children: _jsx(Field, { id: "custom-provider-end-user-field", label: "Nome do campo *", error: errors.endUserId?.field?.message, children: _jsx(Input, { id: "custom-provider-end-user-field", placeholder: "safety_identifier", spellCheck: false, ...register("endUserId.field") }) }) }, "end-user-field")) }), _jsxs(Field, { id: "custom-provider-extra-body", label: "Par\u00E2metros extras (JSON)", error: errors.extraBodyText?.message, children: [_jsx(Textarea, { id: "custom-provider-extra-body", rows: 4, spellCheck: false, vim: false, className: "font-mono text-xs", placeholder: '{ "metadata": { "app": "meu-app" } }', ...register("extraBodyText") }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Objeto JSON mesclado no corpo de toda gera\u00E7\u00E3o. N\u00E3o coloque segredos aqui: o valor fica vis\u00EDvel nesta tela." })] })] }));
}
