import * as React from 'react';

/** Estado "maximizado" do painel de logs: moldura sobre `[data-dashboard-content]` e Esc para restaurar. */
/** `active`: coluna de logs aberta ao lado do formulário. */
declare function useLogsMaximized(active: boolean): {
    logsCardRef: React.RefObject<HTMLDivElement | null>;
    logsMaximized: boolean;
    setLogsMaximized: React.Dispatch<React.SetStateAction<boolean>>;
};

export { useLogsMaximized };
