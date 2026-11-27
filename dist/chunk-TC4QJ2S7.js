"use client";
import {
  IntegrationDebugConsole
} from "./chunk-VTIFRIID.js";
import {
  DebugConsoleCloseButton
} from "./chunk-D3SYM2PM.js";
import {
  DebugLogsDialog
} from "./chunk-MSGD3VX6.js";
import {
  DialogClose,
  DialogDescription,
  DialogTitle
} from "./chunk-Y7LKQC6G.js";
import {
  useIntegrationName
} from "./chunk-G3VHPUDQ.js";

// src/react/central/IntegrationDebugDialog.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function IntegrationDebugDialog({ integrationId, onOpenChange }) {
  return /* @__PURE__ */ jsx(DebugLogsDialog, { openKey: integrationId, onOpenChange, children: integrationId && /* @__PURE__ */ jsx(
    IntegrationDebugConsole,
    {
      integrationId,
      consoleClassName: "h-[60vh]",
      title: /* @__PURE__ */ jsx(IntegrationDebugTitle, { integrationId }),
      description: /* @__PURE__ */ jsx(DialogDescription, { children: "Chamadas, eventos e etapas da integra\xE7\xE3o, iguais aos do console do servidor." }),
      actions: /* @__PURE__ */ jsx(DialogClose, { asChild: true, children: /* @__PURE__ */ jsx(DebugConsoleCloseButton, {}) })
    }
  ) });
}
function IntegrationDebugTitle({ integrationId }) {
  return /* @__PURE__ */ jsxs(DialogTitle, { children: [
    "Logs \u2014 ",
    useIntegrationName(integrationId)
  ] });
}

export {
  IntegrationDebugDialog
};
