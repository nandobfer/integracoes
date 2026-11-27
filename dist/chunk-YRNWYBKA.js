"use client";
import {
  InlineRenameField
} from "./chunk-HEIM7QLC.js";
import {
  ActiveItemRow
} from "./chunk-M5QUG464.js";
import {
  RemoveApiKeyDialog
} from "./chunk-6QBS74VC.js";
import {
  useMakePrimaryAiApiKey,
  useToggleAiApiKey,
  useUpdateAiApiKey
} from "./chunk-F33PUBEQ.js";
import {
  Badge
} from "./chunk-QFALXYMY.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/integrations/ia/features/ai/components/api-keys/ApiKeyItem.tsx
import { useState } from "react";
import { motion } from "framer-motion";
import { Receipt, RefreshCcw, Star } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { renameAiApiKeySchema } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/api-keys";
import { billingSummary } from "@nandobfer/integracoes/modules/integrations/ia/features/ai-billing/schemas";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var PRIMARY_KEY_RULE_MESSAGE = "Esta \xE9 a chave principal: torne outra chave principal antes";
function ApiKeyItem({ provider, providerName, apiKey, hasOthers, onReplaceSecret, onEditBilling }) {
  const toggle = useToggleAiApiKey(provider);
  const makePrimary = useMakePrimaryAiApiKey(provider);
  const rename = useUpdateAiApiKey(provider, "Chave renomeada");
  const [renaming, setRenaming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const pending = toggle.isPending || makePrimary.isPending;
  const requestRemove = () => {
    if (apiKey.primary && hasOthers) {
      toast.error(`${PRIMARY_KEY_RULE_MESSAGE} de remov\xEA-la`);
      return;
    }
    setRemoving(true);
  };
  const deactivate = () => {
    if (apiKey.primary) {
      toast.error(`${PRIMARY_KEY_RULE_MESSAGE} de tir\xE1-la de uso`);
      return;
    }
    toggle.mutate({ id: apiKey.id, selected: false });
  };
  return /* @__PURE__ */ jsx(
    ActiveItemRow,
    {
      label: apiKey.name,
      sublabel: /* @__PURE__ */ jsxs("span", { className: "flex flex-col gap-0.5", children: [
        /* @__PURE__ */ jsx("span", { children: `Segredo definido \xB7 criada em ${format(new Date(apiKey.createdAt), "dd/MM/yyyy", { locale: ptBR })}` }),
        onEditBilling ? /* @__PURE__ */ jsx("span", { "data-slot": "billing-summary", className: "text-foreground/80", children: billingSummary(apiKey.billing ?? { mode: "usage" }) }) : null,
        onEditBilling ? (apiKey.billingNotices ?? []).map((notice) => /* @__PURE__ */ jsx("span", { "data-slot": "billing-notice", children: notice }, notice)) : null
      ] }),
      active: apiKey.active,
      activateLabel: `Usar a chave ${apiKey.name}`,
      deactivateLabel: `Tirar a chave ${apiKey.name} de uso`,
      activateDisabled: pending,
      onActivate: () => toggle.mutate({ id: apiKey.id, selected: true }),
      onDeactivate: deactivate,
      onRename: () => setRenaming(true),
      onRemove: requestRemove,
      badges: apiKey.primary ? /* @__PURE__ */ jsx(motion.span, { className: "flex shrink-0", initial: { scale: 0.8, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { duration: 0.18 }, children: /* @__PURE__ */ jsxs(Badge, { variant: "outline", className: "h-4 gap-0.5 border-primary/60 px-1.5 py-0 text-[10px] leading-none text-primary", children: [
        /* @__PURE__ */ jsx(Star, { className: "h-2.5 w-2.5 fill-current", "aria-hidden": true }),
        "Principal"
      ] }) }, "primary") : null,
      actions: /* @__PURE__ */ jsxs(Fragment, { children: [
        !apiKey.primary ? /* @__PURE__ */ jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Tornar ${apiKey.name} a chave principal`, title: "Tornar principal", disabled: pending, onClick: () => makePrimary.mutate(apiKey.id), children: /* @__PURE__ */ jsx(Star, { className: "h-4 w-4", "aria-hidden": true }) }) : null,
        onEditBilling ? /* @__PURE__ */ jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Plano de cobran\xE7a de ${apiKey.name}`, title: "Plano de cobran\xE7a", onClick: () => onEditBilling(apiKey), children: /* @__PURE__ */ jsx(Receipt, { className: "h-4 w-4", "aria-hidden": true }) }) : null,
        /* @__PURE__ */ jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": `Substituir o segredo de ${apiKey.name}`, title: "Substituir segredo", onClick: () => onReplaceSecret(apiKey), children: /* @__PURE__ */ jsx(RefreshCcw, { className: "h-4 w-4", "aria-hidden": true }) })
      ] }),
      editing: renaming ? /* @__PURE__ */ jsx(
        InlineRenameField,
        {
          defaultValue: apiKey.name,
          label: "Nome da chave",
          schema: renameAiApiKeySchema.shape.name,
          pending: rename.isPending,
          onSave: (name) => rename.mutateAsync({ id: apiKey.id, input: { name } }).then(() => true, () => false),
          onCancel: () => setRenaming(false)
        }
      ) : null,
      children: /* @__PURE__ */ jsx(RemoveApiKeyDialog, { provider, providerName, apiKey, open: removing, onOpenChange: setRemoving })
    }
  );
}

export {
  PRIMARY_KEY_RULE_MESSAGE,
  ApiKeyItem
};
