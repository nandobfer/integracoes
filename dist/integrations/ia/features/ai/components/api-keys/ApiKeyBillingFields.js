"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { aiAppName } from "../../../../config.js";
import { Controller } from "react-hook-form";
import { DatePicker } from "../../../../../../react/ui/date-picker.js";
import { Field } from "../../../../../../react/ui/field.js";
import { FORM_GRID } from "../../../../../../react/ui/form-grid.js";
import { MoneyInput } from "../../../../../../react/ui/money-input.js";
import { FormNumberInput } from "../../../../../../react/ui/number-field.js";
import { OptionTabs } from "../../../../../../react/ui/option-tabs.js";
import { AI_BILLING_CURRENCIES } from "../../../ai-billing/schemas.js";
const errorOf = (errors, name) => errors[name]?.message ?? undefined;
const CURRENCY_OPTIONS = AI_BILLING_CURRENCIES.map((value) => ({ value, label: value === "USD" ? "US$ (dólar)" : "R$ (real)" }));
const Hint = ({ children }) => _jsx("p", { className: "text-xs text-muted-foreground", children: children });
const prefixOf = (currency) => (currency === "USD" ? "US$" : "R$");
function CurrencyTabs({ control, name, id }) {
    return _jsx(Controller, { control: control, name: name, render: ({ field }) => _jsx(OptionTabs, { id: id, options: CURRENCY_OPTIONS, value: field.value ?? "USD", onChange: field.onChange, size: "sm" }) });
}
function DateField({ control, name, id, label, error, hint }) {
    return (_jsxs(Field, { id: id, label: label, error: error, children: [_jsx(Controller, { control: control, name: name, render: ({ field }) => _jsx(DatePicker, { id: id, value: field.value ?? "", onChange: (value) => field.onChange(value || null), placeholder: "Sem data" }) }), hint ? _jsx(Hint, { children: hint }) : null] }));
}
export function SubscriptionFields({ control, errors, currency }) {
    return (_jsxs("div", { className: FORM_GRID, children: [_jsx(Field, { id: "billing-currency", label: "Moeda *", children: _jsx(CurrencyTabs, { control: control, name: "currency", id: "billing-currency" }) }), _jsx(Field, { id: "billing-amount", label: "Mensalidade *", error: errorOf(errors, "amount"), children: _jsx(Controller, { control: control, name: "amount", render: ({ field }) => _jsx(MoneyInput, { id: "billing-amount", prefix: prefixOf(currency), value: field.value, onChange: field.onChange }) }) }), _jsxs(Field, { id: "billing-renewal", label: "Dia de renova\u00E7\u00E3o *", error: errorOf(errors, "renewalDay"), children: [_jsx(FormNumberInput, { control: control, name: "renewalDay", id: "billing-renewal", min: 1, max: 31 }), _jsx(Hint, { children: "Dia do m\u00EAs em que a assinatura renova (31 vira o \u00FAltimo dia nos meses mais curtos)" })] }), _jsxs(Field, { id: "billing-iof", label: "IOF/spread (%)", error: errorOf(errors, "iofPercent"), children: [_jsx(FormNumberInput, { control: control, name: "iofPercent", id: "billing-iof", nullable: true, step: 0.01, min: 0, max: 100, placeholder: "Sem IOF" }), _jsx(Hint, { children: "Opcional: somado \u00E0 mensalidade (ex.: cart\u00E3o em reais numa assinatura em d\u00F3lar)" })] })] }));
}
export function CreditsFields({ control, errors, paidCurrency }) {
    return (_jsxs("div", { className: FORM_GRID, children: [_jsx(Field, { id: "billing-face", label: "Valor de face (US$) *", error: errorOf(errors, "faceValueUsd"), children: _jsx(Controller, { control: control, name: "faceValueUsd", render: ({ field }) => _jsx(MoneyInput, { id: "billing-face", prefix: "US$", value: field.value, onChange: field.onChange }) }) }), _jsx(Field, { id: "billing-paid-currency", label: "Moeda do pagamento *", children: _jsx(CurrencyTabs, { control: control, name: "paidCurrency", id: "billing-paid-currency" }) }), _jsxs(Field, { id: "billing-paid", label: "Valor pago *", error: errorOf(errors, "paidAmount"), children: [_jsx(Controller, { control: control, name: "paidAmount", render: ({ field }) => _jsx(MoneyInput, { id: "billing-paid", prefix: prefixOf(paidCurrency), value: field.value, onChange: field.onChange }) }), _jsx(Hint, { children: "0 quando os cr\u00E9ditos foram concedidos" })] }), _jsx(DateField, { control: control, name: "startsAt", id: "billing-starts", label: "In\u00EDcio", hint: "Vazio = a data em que o plano foi salvo", error: errorOf(errors, "startsAt") }), _jsx(DateField, { control: control, name: "expiresAt", id: "billing-expires", label: "Validade", hint: "Depois dela, as chamadas usam o custo de tabela", error: errorOf(errors, "expiresAt") }), _jsx(DateField, { control: control, name: "exhaustedAt", id: "billing-exhausted", label: "Esgotado em", hint: `Opcional: registre quando o uso fora do ${aiAppName()} esgotou os créditos`, error: errorOf(errors, "exhaustedAt") })] }));
}
