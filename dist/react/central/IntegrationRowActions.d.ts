interface IntegrationRowActionsProps {
    onTest: () => void;
    onDebug: () => void;
    size?: "default" | "sm";
    /** Pode testar a conexão (padrão: sim). */
    canTest?: boolean;
    /** Pode ver os logs de debug (padrão: sim). */
    canLogs?: boolean;
}
/**
 * "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). O debug
 * é sempre ativo: o botão de logs está sempre disponível.
 */
export declare function IntegrationRowActions({ onTest, onDebug, size, canTest, canLogs }: IntegrationRowActionsProps): import("react").JSX.Element | null;
export {};
