"use client";
import {
  MoneyInput
} from "./chunk-2Y4SLJWH.js";
import {
  FormNumberInput
} from "./chunk-PV53567S.js";
import {
  DatePicker
} from "./chunk-RHQRLES4.js";
import {
  OptionTabs
} from "./chunk-VTIP7SLE.js";
import {
  Field
} from "./chunk-LEYTACTJ.js";
import {
  FORM_GRID
} from "./chunk-FLCLNWN5.js";

// src/integrations/ia/features/ai/components/api-keys/ApiKeyBillingFields.tsx
import { aiAppName } from "@nandobfer/integracoes/modules/integrations/ia/config";
import { Controller } from "react-hook-form";
import { AI_BILLING_CURRENCIES } from "@nandobfer/integracoes/modules/integrations/ia/features/ai-billing/schemas";
import { jsx, jsxs } from "react/jsx-runtime";
var errorOf = (errors, name) => errors[name]?.message ?? void 0;
var CURRENCY_OPTIONS = AI_BILLING_CURRENCIES.map((value) => ({ value, label: value === "USD" ? "US$ (d\xF3lar)" : "R$ (real)" }));
var Hint = ({ children }) => /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children });
var prefixOf = (currency) => currency === "USD" ? "US$" : "R$";
function CurrencyTabs({ control, name, id }) {
  return /* @__PURE__ */ jsx(Controller, { control, name, render: ({ field }) => /* @__PURE__ */ jsx(OptionTabs, { id, options: CURRENCY_OPTIONS, value: field.value ?? "USD", onChange: field.onChange, size: "sm" }) });
}
function DateField({ control, name, id, label, error, hint }) {
  return /* @__PURE__ */ jsxs(Field, { id, label, error, children: [
    /* @__PURE__ */ jsx(Controller, { control, name, render: ({ field }) => /* @__PURE__ */ jsx(DatePicker, { id, value: field.value ?? "", onChange: (value) => field.onChange(value || null), placeholder: "Sem data" }) }),
    hint ? /* @__PURE__ */ jsx(Hint, { children: hint }) : null
  ] });
}
function SubscriptionFields({ control, errors, currency }) {
  return /* @__PURE__ */ jsxs("div", { className: FORM_GRID, children: [
    /* @__PURE__ */ jsx(Field, { id: "billing-currency", label: "Moeda *", children: /* @__PURE__ */ jsx(CurrencyTabs, { control, name: "currency", id: "billing-currency" }) }),
    /* @__PURE__ */ jsx(Field, { id: "billing-amount", label: "Mensalidade *", error: errorOf(errors, "amount"), children: /* @__PURE__ */ jsx(Controller, { control, name: "amount", render: ({ field }) => /* @__PURE__ */ jsx(MoneyInput, { id: "billing-amount", prefix: prefixOf(currency), value: field.value, onChange: field.onChange }) }) }),
    /* @__PURE__ */ jsxs(Field, { id: "billing-renewal", label: "Dia de renova\xE7\xE3o *", error: errorOf(errors, "renewalDay"), children: [
      /* @__PURE__ */ jsx(FormNumberInput, { control, name: "renewalDay", id: "billing-renewal", min: 1, max: 31 }),
      /* @__PURE__ */ jsx(Hint, { children: "Dia do m\xEAs em que a assinatura renova (31 vira o \xFAltimo dia nos meses mais curtos)" })
    ] }),
    /* @__PURE__ */ jsxs(Field, { id: "billing-iof", label: "IOF/spread (%)", error: errorOf(errors, "iofPercent"), children: [
      /* @__PURE__ */ jsx(FormNumberInput, { control, name: "iofPercent", id: "billing-iof", nullable: true, step: 0.01, min: 0, max: 100, placeholder: "Sem IOF" }),
      /* @__PURE__ */ jsx(Hint, { children: "Opcional: somado \xE0 mensalidade (ex.: cart\xE3o em reais numa assinatura em d\xF3lar)" })
    ] })
  ] });
}
function CreditsFields({ control, errors, paidCurrency }) {
  return /* @__PURE__ */ jsxs("div", { className: FORM_GRID, children: [
    /* @__PURE__ */ jsx(Field, { id: "billing-face", label: "Valor de face (US$) *", error: errorOf(errors, "faceValueUsd"), children: /* @__PURE__ */ jsx(Controller, { control, name: "faceValueUsd", render: ({ field }) => /* @__PURE__ */ jsx(MoneyInput, { id: "billing-face", prefix: "US$", value: field.value, onChange: field.onChange }) }) }),
    /* @__PURE__ */ jsx(Field, { id: "billing-paid-currency", label: "Moeda do pagamento *", children: /* @__PURE__ */ jsx(CurrencyTabs, { control, name: "paidCurrency", id: "billing-paid-currency" }) }),
    /* @__PURE__ */ jsxs(Field, { id: "billing-paid", label: "Valor pago *", error: errorOf(errors, "paidAmount"), children: [
      /* @__PURE__ */ jsx(Controller, { control, name: "paidAmount", render: ({ field }) => /* @__PURE__ */ jsx(MoneyInput, { id: "billing-paid", prefix: prefixOf(paidCurrency), value: field.value, onChange: field.onChange }) }),
      /* @__PURE__ */ jsx(Hint, { children: "0 quando os cr\xE9ditos foram concedidos" })
    ] }),
    /* @__PURE__ */ jsx(DateField, { control, name: "startsAt", id: "billing-starts", label: "In\xEDcio", hint: "Vazio = a data em que o plano foi salvo", error: errorOf(errors, "startsAt") }),
    /* @__PURE__ */ jsx(DateField, { control, name: "expiresAt", id: "billing-expires", label: "Validade", hint: "Depois dela, as chamadas usam o custo de tabela", error: errorOf(errors, "expiresAt") }),
    /* @__PURE__ */ jsx(DateField, { control, name: "exhaustedAt", id: "billing-exhausted", label: "Esgotado em", hint: `Opcional: registre quando o uso fora do ${aiAppName()} esgotou os cr\xE9ditos`, error: errorOf(errors, "exhaustedAt") })
  ] });
}

export {
  SubscriptionFields,
  CreditsFields
};
