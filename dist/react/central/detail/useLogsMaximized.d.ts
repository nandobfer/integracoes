/** Estado "maximizado" do painel de logs: moldura sobre `[data-dashboard-content]` e Esc para restaurar. */
/** `active`: coluna de logs aberta ao lado do formulário. */
export declare function useLogsMaximized(active: boolean): {
    logsCardRef: import("react").RefObject<HTMLDivElement | null>;
    logsMaximized: boolean;
    setLogsMaximized: import("react").Dispatch<import("react").SetStateAction<boolean>>;
};
