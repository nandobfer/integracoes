"use client";
import {
  SegmentedField
} from "./chunk-C5NWJ3IZ.js";
import {
  Textarea
} from "./chunk-ECMSNYW3.js";
import {
  Switch
} from "./chunk-OHUTAFYH.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-Q6OH4OCE.js";
import {
  Label
} from "./chunk-O6BIWLBV.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";

// src/react/central/PublicField.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function FieldLabel({ field, htmlFor }) {
  return /* @__PURE__ */ jsxs(Label, { htmlFor, children: [
    field.label,
    field.required && /* @__PURE__ */ jsx("span", { className: "text-destructive", children: " *" }),
    field.unit && /* @__PURE__ */ jsxs("span", { className: "ml-1 text-xs font-normal text-muted-foreground", children: [
      "(",
      field.unit,
      ")"
    ] })
  ] });
}
function PublicField({ field, value, onChange, disabled }) {
  const inputId = `field-${field.key}`;
  const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
  const description = field.description && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: field.description });
  if (field.kind === "boolean") {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsx(Label, { htmlFor: inputId, children: field.label }),
      /* @__PURE__ */ jsxs("div", { className: "flex h-10 items-center gap-3", children: [
        /* @__PURE__ */ jsx(Switch, { id: inputId, checked: value === true, onCheckedChange: onChange, disabled }),
        field.description && /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: field.description })
      ] })
    ] });
  }
  if (field.kind === "segmented") {
    return /* @__PURE__ */ jsx(SegmentedField, { field, value: text, onChange, disabled });
  }
  if (field.kind === "select") {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsx(FieldLabel, { field, htmlFor: inputId }),
      /* @__PURE__ */ jsxs(Select, { value: text || String(field.defaultValue ?? ""), onValueChange: onChange, disabled, children: [
        /* @__PURE__ */ jsx(SelectTrigger, { id: inputId, "aria-label": field.label, children: /* @__PURE__ */ jsx(SelectValue, {}) }),
        /* @__PURE__ */ jsx(SelectContent, { children: (field.options ?? []).map((option) => /* @__PURE__ */ jsx(SelectItem, { value: option.value, children: option.label }, option.value)) })
      ] }),
      description
    ] });
  }
  if (field.kind === "textarea") {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsx(FieldLabel, { field, htmlFor: inputId }),
      /* @__PURE__ */ jsx(
        Textarea,
        {
          id: inputId,
          rows: 4,
          maxLength: 2e3,
          placeholder: field.placeholder ?? (field.defaultValue !== void 0 ? String(field.defaultValue) : void 0),
          value: text,
          onChange: (event) => onChange(event.target.value),
          disabled
        }
      ),
      description
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
    /* @__PURE__ */ jsx(FieldLabel, { field, htmlFor: inputId }),
    /* @__PURE__ */ jsx(
      Input,
      {
        id: inputId,
        type: field.kind === "number" ? "number" : "text",
        inputMode: field.kind === "number" ? "numeric" : void 0,
        min: field.min,
        max: field.max,
        placeholder: field.placeholder ?? (field.defaultValue !== void 0 ? String(field.defaultValue) : void 0),
        value: text,
        onChange: (event) => onChange(event.target.value),
        disabled,
        className: field.kind === "url" ? "font-mono text-xs" : void 0
      }
    ),
    description
  ] });
}

export {
  PublicField
};
