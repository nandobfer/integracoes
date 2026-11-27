"use client";
import {
  CustomProviderDialog
} from "./chunk-7DFWCVTM.js";
import {
  useAiCustomProviders,
  useDeleteAiCustomProvider
} from "./chunk-TWHTUYSI.js";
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
import {
  Skeleton
} from "./chunk-MUSBIDLS.js";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "./chunk-KD6EFCN2.js";
import {
  useIntegrationsRegistry
} from "./chunk-BKTMTSRT.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/integrations/ia/features/ai/components/custom/CustomProviderCard.tsx
import { useState } from "react";
import { useRouter } from "next/navigation.js";
import { Loader2, Pencil, Plug, Trash2 } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function CustomProviderCard({ providerId }) {
  const registry = useIntegrationsRegistry();
  const router = useRouter();
  const { data, isLoading } = useAiCustomProviders();
  const provider = data?.find((item) => item.providerId === providerId) ?? null;
  const remove = useDeleteAiCustomProvider(provider?.slug ?? "");
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  if (isLoading) return /* @__PURE__ */ jsx(Skeleton, { className: "h-32 w-full", "data-slot": "custom-provider-skeleton" });
  if (!provider) return null;
  return /* @__PURE__ */ jsxs(Card, { "data-slot": "custom-provider-card", children: [
    /* @__PURE__ */ jsxs(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 space-y-1.5", children: [
        /* @__PURE__ */ jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx(Plug, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          "Provedor customizado"
        ] }),
        /* @__PURE__ */ jsxs(CardDescription, { className: "break-all", children: [
          "OpenAI compatible em ",
          provider.baseUrl
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex shrink-0 gap-2", children: [
        /* @__PURE__ */ jsxs(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent", onClick: () => setEditing(true), children: [
          /* @__PURE__ */ jsx(Pencil, { className: "h-4 w-4", "aria-hidden": true }),
          "Editar"
        ] }),
        /* @__PURE__ */ jsxs(Button, { type: "button", size: "sm", variant: "outline", className: "gap-1.5 bg-transparent text-destructive", onClick: () => setConfirming(true), children: [
          /* @__PURE__ */ jsx(Trash2, { className: "h-4 w-4", "aria-hidden": true }),
          "Excluir"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx(CardContent, { className: "text-sm text-muted-foreground", children: provider.manualModels.length === 0 ? "Nenhum modelo cadastrado \xE0 m\xE3o: a lista vem de /models." : `${provider.manualModels.length} modelo(s) cadastrado(s) \xE0 m\xE3o: ${provider.manualModels.map((model) => model.label || model.id).join(", ")}` }),
    /* @__PURE__ */ jsx(CustomProviderDialog, { target: provider, open: editing, onOpenChange: setEditing }),
    /* @__PURE__ */ jsx(AlertDialog, { open: confirming, onOpenChange: setConfirming, children: /* @__PURE__ */ jsxs(AlertDialogContent, { children: [
      /* @__PURE__ */ jsxs(AlertDialogHeader, { children: [
        /* @__PURE__ */ jsxs(AlertDialogTitle, { children: [
          "Excluir \u201C",
          provider.name,
          "\u201D?"
        ] }),
        /* @__PURE__ */ jsx(AlertDialogDescription, { children: "O cadastro, a configura\xE7\xE3o e as chaves de API deste provedor s\xE3o apagados. O hist\xF3rico de consumo continua no painel. Features e agentes que usam este provedor deixam de gerar at\xE9 voc\xEA escolher outro." })
      ] }),
      /* @__PURE__ */ jsxs(AlertDialogFooter, { children: [
        /* @__PURE__ */ jsx(AlertDialogCancel, { disabled: remove.isPending, children: "Cancelar" }),
        /* @__PURE__ */ jsxs(
          AlertDialogAction,
          {
            disabled: remove.isPending,
            onClick: (event) => {
              event.preventDefault();
              void remove.mutateAsync().then(() => {
                setConfirming(false);
                router.push(registry.path("ai"));
              }, () => void 0);
            },
            children: [
              remove.isPending && /* @__PURE__ */ jsx(Loader2, { className: "mr-1.5 h-4 w-4 animate-spin", "aria-hidden": true }),
              "Excluir"
            ]
          }
        )
      ] })
    ] }) })
  ] });
}

export {
  CustomProviderCard
};
