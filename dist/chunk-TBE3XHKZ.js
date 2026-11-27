"use client";
import {
  useCreateAiApiKey,
  useUpdateAiApiKey
} from "./chunk-444W6FTA.js";
import {
  Field
} from "./chunk-LEYTACTJ.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "./chunk-Y7LKQC6G.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/integrations/ia/features/ai/components/api-keys/ApiKeyFormDialog.tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { createAiApiKeySchema, replaceAiApiKeySecretSchema } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/api-keys";
import { jsx, jsxs } from "react/jsx-runtime";
var REPLACE_FORM_SCHEMA = replaceAiApiKeySecretSchema.extend({ name: z.string() });
function ApiKeyFormDialog({ provider, providerName, target, open, onOpenChange }) {
  const replacing = target !== null;
  const create = useCreateAiApiKey(provider);
  const update = useUpdateAiApiKey(provider, "Segredo da chave substitu\xEDdo");
  const pending = create.isPending || update.isPending;
  const form = useForm({
    resolver: zodResolver(replacing ? REPLACE_FORM_SCHEMA : createAiApiKeySchema),
    mode: "onChange",
    defaultValues: { name: "", secret: "" }
  });
  const { errors } = form.formState;
  const submit = form.handleSubmit(async (values) => {
    const done = replacing ? await update.mutateAsync({ id: target.id, input: { secret: values.secret } }).then(() => true, () => false) : await create.mutateAsync(values).then(() => true, () => false);
    if (done) {
      form.reset();
      onOpenChange(false);
    }
  });
  const onKeyDown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    event.stopPropagation();
    void submit();
  };
  return /* @__PURE__ */ jsx(
    Dialog,
    {
      open,
      onOpenChange: (next) => {
        if (!next) form.reset();
        onOpenChange(next);
      },
      children: /* @__PURE__ */ jsxs(DialogContent, { className: "sm:max-w-lg", children: [
        /* @__PURE__ */ jsxs(DialogHeader, { children: [
          /* @__PURE__ */ jsx(DialogTitle, { children: replacing ? `Substituir o segredo de "${target.name}"` : `Nova chave de API \u2014 ${providerName}` }),
          /* @__PURE__ */ jsx(DialogDescription, { children: replacing ? `O nome e o hist\xF3rico de consumo continuam nesta chave.${target.active ? " Ela est\xE1 em uso: o provedor passa a usar o novo segredo na hora." : ""}` : "O segredo \xE9 cifrado no servidor e nunca \xE9 exibido de novo. A primeira chave do provedor j\xE1 entra em uso." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-4", onKeyDown, children: [
          !replacing && /* @__PURE__ */ jsx(Field, { id: "ai-api-key-name", label: "Nome *", error: errors.name?.message, children: /* @__PURE__ */ jsx(Input, { id: "ai-api-key-name", placeholder: "Ex.: Conta pessoal", autoFocus: true, ...form.register("name") }) }),
          /* @__PURE__ */ jsx(Field, { id: "ai-api-key-secret", label: replacing ? "Novo segredo *" : "Chave de API *", error: errors.secret?.message, children: /* @__PURE__ */ jsx(Input, { id: "ai-api-key-secret", type: "password", autoComplete: "off", spellCheck: false, autoFocus: replacing, ...form.register("secret") }) })
        ] }),
        /* @__PURE__ */ jsxs(DialogFooter, { children: [
          /* @__PURE__ */ jsx(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), disabled: pending, children: "Cancelar" }),
          /* @__PURE__ */ jsxs(Button, { type: "button", className: "gap-1.5", disabled: pending || !form.formState.isValid, onClick: () => void submit(), children: [
            pending && /* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin", "aria-hidden": true }),
            replacing ? "Substituir" : "Adicionar"
          ] })
        ] })
      ] })
    }
  );
}

export {
  ApiKeyFormDialog
};
