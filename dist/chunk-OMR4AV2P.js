"use client";
import {
  ApiKeyFormDialog
} from "./chunk-TBE3XHKZ.js";
import {
  ApiKeyItem
} from "./chunk-ZEISPN2Q.js";
import {
  ACTIVE_ITEM_ROW_SKELETON_CLASS
} from "./chunk-M5QUG464.js";
import {
  ApiKeyBillingDialog
} from "./chunk-D6FCVJ6V.js";
import {
  useAiApiKeys,
  useAiApiKeysRealtime
} from "./chunk-444W6FTA.js";
import {
  EmptyState
} from "./chunk-5LYPY55K.js";
import {
  ErrorState
} from "./chunk-3POOQQJY.js";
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
  Button
} from "./chunk-W7QMT3AH.js";
import {
  apiErrorMessage
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/components/api-keys/ApiKeysCard.tsx
import { aiAppName, aiKeyRingNote } from "@nandobfer/integracoes/modules/integrations/ia/config";
import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Info, KeyRound, Plus } from "lucide-react";
import { hasKeyBilling } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/api-keys";
import { jsx, jsxs } from "react/jsx-runtime";
function ApiKeysCard({ provider, providerName }) {
  const keys = useAiApiKeys(provider);
  useAiApiKeysRealtime(provider);
  const [dialog, setDialog] = useState({ open: false, target: null });
  const [billing, setBilling] = useState({ open: false, target: null });
  const rows = keys.data ?? [];
  return /* @__PURE__ */ jsxs(Card, { children: [
    /* @__PURE__ */ jsxs(CardHeader, { className: "flex flex-row items-start justify-between gap-3 space-y-0", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx(KeyRound, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
          "Chaves de API"
        ] }),
        /* @__PURE__ */ jsxs(CardDescription, { children: [
          "Cadastre v\xE1rias chaves com nome e clique para p\xF4r ou tirar cada uma de uso. Com mais de uma em uso, o ",
          aiAppName(),
          " reveza as chaves a cada gera\xE7\xE3o e, se uma falhar (recusada, sem saldo ou no limite), tenta a pr\xF3xima. O segredo nunca \xE9 exibido."
        ] }),
        aiKeyRingNote(provider) ? /* @__PURE__ */ jsxs("p", { className: "flex items-start gap-1.5 text-xs text-muted-foreground", "data-slot": "key-ring-note", children: [
          /* @__PURE__ */ jsx(Info, { className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-primary", "aria-hidden": true }),
          aiKeyRingNote(provider)
        ] }) : null
      ] }),
      /* @__PURE__ */ jsxs(Button, { type: "button", size: "sm", className: "gap-1.5", onClick: () => setDialog({ open: true, target: null }), children: [
        /* @__PURE__ */ jsx(Plus, { className: "h-4 w-4", "aria-hidden": true }),
        "Adicionar chave"
      ] })
    ] }),
    /* @__PURE__ */ jsx(CardContent, { children: keys.isLoading ? /* @__PURE__ */ jsxs("div", { className: "space-y-2", role: "status", "aria-label": "Carregando chaves de API", children: [
      /* @__PURE__ */ jsx(Skeleton, { className: ACTIVE_ITEM_ROW_SKELETON_CLASS }),
      /* @__PURE__ */ jsx(Skeleton, { className: ACTIVE_ITEM_ROW_SKELETON_CLASS })
    ] }) : keys.isError ? /* @__PURE__ */ jsx(ErrorState, { title: "N\xE3o foi poss\xEDvel carregar as chaves", description: apiErrorMessage(keys.error, "Tente novamente."), onRetry: () => void keys.refetch() }) : rows.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { icon: KeyRound, title: "Nenhuma chave de API", description: `Sem chave em uso o ${providerName} fica "N\xE3o configurado".`, actionLabel: "Adicionar chave", onAction: () => setDialog({ open: true, target: null }) }) : /* @__PURE__ */ jsx("ul", { className: "space-y-2", "aria-label": `Chaves de API do ${providerName}`, children: /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: rows.map((apiKey) => /* @__PURE__ */ jsx(ApiKeyItem, { provider, providerName, apiKey, hasOthers: rows.length > 1, onReplaceSecret: (target) => setDialog({ open: true, target }), onEditBilling: hasKeyBilling(provider) ? (target) => setBilling({ open: true, target }) : void 0 }, apiKey.id)) }) }) }),
    /* @__PURE__ */ jsx(
      ApiKeyFormDialog,
      {
        provider,
        providerName,
        target: dialog.target,
        open: dialog.open,
        onOpenChange: (open) => setDialog((current) => ({ ...current, open }))
      },
      dialog.target?.id ?? "new"
    ),
    hasKeyBilling(provider) ? /* @__PURE__ */ jsx(ApiKeyBillingDialog, { provider, target: billing.target, open: billing.open, onOpenChange: (open) => setBilling((current) => ({ ...current, open })) }) : null
  ] });
}

export {
  ApiKeysCard
};
