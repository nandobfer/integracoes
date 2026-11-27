import * as React from 'react';

/** Integração com o diálogo de teste ou de debug aberto. */
declare function useIntegrationActionDialogs(): {
    testing: string | null;
    debugging: string | null;
    openTest: React.Dispatch<React.SetStateAction<string | null>>;
    openDebug: React.Dispatch<React.SetStateAction<string | null>>;
    closeTest: () => void;
    closeDebug: () => void;
};
type IntegrationActionDialogsState = ReturnType<typeof useIntegrationActionDialogs>;
/** Diálogos "Testar conexão" e "Logs de debug" (lista de `/integracoes` e submenu da sidebar). */
declare function IntegrationActionDialogs({ state }: {
    state: IntegrationActionDialogsState;
}): React.JSX.Element;

export { IntegrationActionDialogs, useIntegrationActionDialogs };
