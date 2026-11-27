"use client";
import {
  useRemoveAiApiKey
} from "./chunk-444W6FTA.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "./chunk-JNEXLWXV.js";

// src/integrations/ia/features/ai/components/api-keys/RemoveApiKeyDialog.tsx
import { aiAppName } from "@nandobfer/integracoes/modules/integrations/ia/config";
import { Loader2 } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function removeApiKeyMessage(apiKey, providerName) {
  const history = 'O consumo j\xE1 medido com esta chave continua no filtro "Chaves removidas".';
  if (apiKey.primary) return `Esta \xE9 a \xFAnica chave e est\xE1 em uso: o ${providerName} fica "N\xE3o configurado" e as features que dependem dele ficam indispon\xEDveis at\xE9 voc\xEA adicionar outra chave.`;
  if (apiKey.active) return `A chave sai do rod\xEDzio e o segredo \xE9 apagado do ${aiAppName()}; as outras chaves em uso continuam atendendo o ${providerName}. ${history}`;
  return `O segredo \xE9 apagado do ${aiAppName()}. ${history}`;
}
function RemoveApiKeyDialog({ provider, providerName, apiKey, open, onOpenChange }) {
  const remove = useRemoveAiApiKey(provider);
  return /* @__PURE__ */ jsx(AlertDialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs(AlertDialogContent, { children: [
    /* @__PURE__ */ jsxs(AlertDialogHeader, { children: [
      /* @__PURE__ */ jsxs(AlertDialogTitle, { children: [
        'Remover a chave "',
        apiKey.name,
        '"?'
      ] }),
      /* @__PURE__ */ jsx(AlertDialogDescription, { children: removeApiKeyMessage(apiKey, providerName) })
    ] }),
    /* @__PURE__ */ jsxs(AlertDialogFooter, { children: [
      /* @__PURE__ */ jsx(AlertDialogCancel, { children: "Cancelar" }),
      /* @__PURE__ */ jsxs(
        AlertDialogAction,
        {
          className: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
          disabled: remove.isPending,
          onClick: (event) => {
            event.preventDefault();
            remove.mutate(apiKey.id, { onSuccess: () => onOpenChange(false) });
          },
          children: [
            remove.isPending && /* @__PURE__ */ jsx(Loader2, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }),
            "Remover"
          ]
        }
      )
    ] })
  ] }) });
}

export {
  removeApiKeyMessage,
  RemoveApiKeyDialog
};
