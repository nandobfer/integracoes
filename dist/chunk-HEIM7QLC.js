"use client";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/react/list/InlineRenameField.tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function InlineRenameField({ defaultValue, label, schema, pending, onSave, onCancel }) {
  const form = useForm({ resolver: zodResolver(z.object({ value: schema })), mode: "onChange", defaultValues: { value: defaultValue } });
  const error = form.formState.errors.value?.message;
  const submit = form.handleSubmit(async ({ value }) => {
    if (await onSave(value)) onCancel();
  });
  return /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
      /* @__PURE__ */ jsx(
        Input,
        {
          autoFocus: true,
          "aria-label": label,
          ...form.register("value"),
          onKeyDown: (event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              onCancel();
            }
            if (event.key !== "Enter") return;
            event.preventDefault();
            event.stopPropagation();
            void submit();
          }
        }
      ),
      /* @__PURE__ */ jsxs(Button, { type: "button", size: "sm", disabled: pending || !form.formState.isValid, onClick: () => void submit(), children: [
        pending && /* @__PURE__ */ jsx(Loader2, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }),
        "Salvar"
      ] }),
      /* @__PURE__ */ jsx(Button, { type: "button", size: "sm", variant: "ghost", onClick: onCancel, children: "Cancelar" })
    ] }),
    error && /* @__PURE__ */ jsx("p", { role: "alert", className: "text-xs text-destructive", children: error })
  ] });
}

export {
  InlineRenameField
};
