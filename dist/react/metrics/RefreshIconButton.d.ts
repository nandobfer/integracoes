interface RefreshIconButtonProps {
    onClick: () => void;
    /** Leitura em andamento: o ícone gira (parado com movimento reduzido). */
    busy: boolean;
    disabled?: boolean;
    ariaLabel: string;
}
/** Botão "Atualizar" dos painéis de consumo (quota do OpenCode e recursos do servidor). */
export declare function RefreshIconButton({ onClick, busy, disabled, ariaLabel }: RefreshIconButtonProps): import("react").JSX.Element;
export {};
