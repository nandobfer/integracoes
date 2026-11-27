/** Integração com o diálogo de teste ou de debug aberto. */
export declare function useIntegrationActionDialogs(): {
    testing: string | null;
    debugging: string | null;
    openTest: import("react").Dispatch<import("react").SetStateAction<string | null>>;
    openDebug: import("react").Dispatch<import("react").SetStateAction<string | null>>;
    closeTest: () => void;
    closeDebug: () => void;
};
type IntegrationActionDialogsState = ReturnType<typeof useIntegrationActionDialogs>;
/** Diálogos "Testar conexão" e "Logs de debug" (lista de `/integracoes` e submenu da sidebar). */
export declare function IntegrationActionDialogs({ state }: {
    state: IntegrationActionDialogsState;
}): import("react").JSX.Element;
export {};
