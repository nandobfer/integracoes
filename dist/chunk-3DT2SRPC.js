"use client";
import {
  IntegrationDebugDialog
} from "./chunk-TC4QJ2S7.js";
import {
  IntegrationTestDialog
} from "./chunk-6AQYE6VH.js";

// src/react/central/IntegrationActionDialogs.tsx
import { useState } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function useIntegrationActionDialogs() {
  const [testing, setTesting] = useState(null);
  const [debugging, setDebugging] = useState(null);
  return { testing, debugging, openTest: setTesting, openDebug: setDebugging, closeTest: () => setTesting(null), closeDebug: () => setDebugging(null) };
}
function IntegrationActionDialogs({ state }) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(IntegrationTestDialog, { integrationId: state.testing, onOpenChange: (open) => !open && state.closeTest() }),
    /* @__PURE__ */ jsx(IntegrationDebugDialog, { integrationId: state.debugging, onOpenChange: (open) => !open && state.closeDebug() })
  ] });
}

export {
  useIntegrationActionDialogs,
  IntegrationActionDialogs
};
