"use client";
import {
  IntegrationDebugConsole
} from "./chunk-VTIFRIID.js";
import {
  DebugConsoleCloseButton
} from "./chunk-D3SYM2PM.js";
import {
  DebugLogsPanel
} from "./chunk-JPIKM7NZ.js";

// src/react/central/detail/LogsPanel.tsx
import { Bug } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
function LogsPanel({ id, visible, debugHeight, logsCardRef, maximized, onMaximizedChange, onClose, panelId }) {
  return /* @__PURE__ */ jsx(DebugLogsPanel, { visible, debugHeight, logsCardRef, panelId, testId: "integration-debug-panel", children: /* @__PURE__ */ jsx(
    IntegrationDebugConsole,
    {
      integrationId: id,
      className: "flex-1",
      consoleClassName: "min-h-0 flex-1",
      maximized,
      onMaximizedChange,
      actions: /* @__PURE__ */ jsx(DebugConsoleCloseButton, { onClick: onClose }),
      title: /* @__PURE__ */ jsxs("h2", { className: "flex items-center gap-2 text-base font-semibold", children: [
        /* @__PURE__ */ jsx(Bug, { className: "h-4 w-4 text-amber-600" }),
        " Logs"
      ] })
    }
  ) });
}

export {
  LogsPanel
};
