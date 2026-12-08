"use client";
import { createContext, useContext, useEffect } from "react";
/**
 * Abaixo de `xl` não há espaço para a coluna de debug ao lado do formulário: o botão do título
 * abre os logs na janela (`IntegrationDebugDialog`), a mesma da lista de integrações.
 */
export const DEBUG_DIALOG_MEDIA_QUERY = "(max-width: 1279px)";
const IntegrationDebugToggleContext = createContext(null);
export const IntegrationDebugToggleProvider = IntegrationDebugToggleContext.Provider;
/** Liga/desliga da visualização dos logs; `null` fora do editor da integração. */
export function useIntegrationDebugToggle() {
    return useContext(IntegrationDebugToggleContext);
}
const IntegrationDebugTargetContext = createContext(null);
/** Uso interno: o editor da página entrega quem troca o alvo dos logs. */
export const IntegrationDebugTargetProvider = IntegrationDebugTargetContext.Provider;
/**
 * Integração hospedada como aba: enquanto montada, o botão de logs do título da página mostra os logs dela (coluna ao
 * lado no `xl`, janela abaixo); ao desmontar, volta para a integração da página. Fora do editor de uma página, não
 * faz nada.
 */
export function useHostedDebugTarget(target) {
    const setTarget = useContext(IntegrationDebugTargetContext);
    const id = target?.id;
    const name = target?.name;
    const available = target?.available;
    useEffect(() => {
        if (!setTarget || !id)
            return;
        setTarget({ id, name: name ?? id, available: available ?? true });
        return () => setTarget(null);
    }, [setTarget, id, name, available]);
}
