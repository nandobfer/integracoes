interface IntegrationRowActionsProps {
    onTest: () => void;
    onDebug: () => void;
    size?: "default" | "sm";
}
/**
 * "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). O debug
 * é sempre ativo: o botão de logs está sempre disponível.
 */
export declare function IntegrationRowActions({ onTest, onDebug, size }: IntegrationRowActionsProps): import("react").JSX.Element;
export {};
