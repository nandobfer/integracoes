interface IntegrationRowActionsProps {
    onTest: () => void;
    onDebug: () => void;
    size?: "default" | "sm";
    /** Pode testar a conexão (padrão: sim). */
    canTest?: boolean;
    /** Pode ver os logs de debug (padrão: sim). */
    canLogs?: boolean;
    /** A integração tem teste de conexão (padrão: sim). Sem teste, o botão fica desabilitado com o motivo. */
    testable?: boolean;
}
/**
 * "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). O debug
 * é sempre ativo: o botão de logs está sempre disponível.
 */
export declare function IntegrationRowActions({ onTest, onDebug, size, canTest, canLogs, testable }: IntegrationRowActionsProps): import("react").JSX.Element | null;
export {};
