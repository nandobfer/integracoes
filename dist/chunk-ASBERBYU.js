"use client";
import {
  useIntegrationDebugToggle
} from "./chunk-SRCYOAI6.js";
import {
  DebugToggleIconButton
} from "./chunk-ZCMKJDZV.js";

// src/react/central/detail/DebugToggleButton.tsx
import { jsx } from "react/jsx-runtime";
function DebugToggleButton() {
  const debug = useIntegrationDebugToggle();
  return /* @__PURE__ */ jsx(DebugToggleIconButton, { visible: !!debug?.available, open: !!debug?.open, onToggle: () => debug?.toggle(), panelId: debug?.panelId ?? "" });
}

export {
  DebugToggleButton
};
