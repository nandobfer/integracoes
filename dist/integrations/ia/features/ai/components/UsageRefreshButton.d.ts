interface UsageRefreshButtonProps {
    fetching: boolean;
    disabled?: boolean;
    onClick: () => void;
}
/** Ação Atualizar dos painéis de consumo, com o ícone girando enquanto a consulta está em curso. */
export declare function UsageRefreshButton({ fetching, disabled, onClick }: UsageRefreshButtonProps): import("react").JSX.Element;
export {};
