"use client";

// src/react/ui/portal-container.tsx
import { createContext, useContext } from "react";
import { jsx } from "react/jsx-runtime";
var PortalContainerContext = createContext(null);
function PortalContainerProvider({ container, children }) {
  return /* @__PURE__ */ jsx(PortalContainerContext.Provider, { value: container, children });
}
function usePortalContainer() {
  return useContext(PortalContainerContext) ?? void 0;
}

export {
  PortalContainerProvider,
  usePortalContainer
};
