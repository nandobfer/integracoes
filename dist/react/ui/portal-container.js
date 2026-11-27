"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext } from "react";
/**
 * Onde os wrappers de `src/components/ui` desenham os painéis flutuantes (popover, menu, dica,
 * seletor, diálogo). Sem provider, o Radix usa o `document.body`. Um elemento em tela cheia do
 * navegador só mostra o que está DENTRO dele: quem entra em tela cheia aponta o provider para o
 * próprio elemento, senão os painéis abririam invisíveis.
 */
const PortalContainerContext = createContext(null);
export function PortalContainerProvider({ container, children }) {
    return _jsx(PortalContainerContext.Provider, { value: container, children: children });
}
/** Contêiner atual dos portais (`undefined` = o padrão do Radix, o `document.body`). */
export function usePortalContainer() {
    return useContext(PortalContainerContext) ?? undefined;
}
