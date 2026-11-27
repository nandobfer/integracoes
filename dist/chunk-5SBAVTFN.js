"use client";
import {
  TableAction
} from "./chunk-PD7BE6B3.js";

// src/react/central/IntegrationRowActions.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var DEBUG_DISABLED_REASON = "Ative o modo debug na integra\xE7\xE3o para acompanhar os logs";
function IntegrationRowActions({ integration, onTest, onDebug, size }) {
  return /* @__PURE__ */ jsxs("div", { className: "flex shrink-0 items-center gap-1", children: [
    /* @__PURE__ */ jsx(TableAction, { type: "test", onClick: onTest, size }),
    /* @__PURE__ */ jsx(TableAction, { type: "debug", onClick: onDebug, disabled: !integration.debugMode, disabledReason: DEBUG_DISABLED_REASON, size })
  ] });
}

export {
  DEBUG_DISABLED_REASON,
  IntegrationRowActions
};
