"use client";

// src/react/central/detail/debug-toggle-context.tsx
import { createContext, useContext } from "react";
var DEBUG_DIALOG_MEDIA_QUERY = "(max-width: 1279px)";
var IntegrationDebugToggleContext = createContext(null);
var IntegrationDebugToggleProvider = IntegrationDebugToggleContext.Provider;
function useIntegrationDebugToggle() {
  return useContext(IntegrationDebugToggleContext);
}

export {
  DEBUG_DIALOG_MEDIA_QUERY,
  IntegrationDebugToggleProvider,
  useIntegrationDebugToggle
};
