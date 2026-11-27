import * as React from 'react';

interface UsageRefreshButtonProps {
    fetching: boolean;
    disabled?: boolean;
    onClick: () => void;
}
/** Ação Atualizar dos painéis de consumo, com o ícone girando enquanto a consulta está em curso. */
declare function UsageRefreshButton({ fetching, disabled, onClick }: UsageRefreshButtonProps): React.JSX.Element;

export { UsageRefreshButton };
