import type { IntegrationListItemDto } from "../../core/dto";
export declare const DEBUG_DISABLED_REASON = "Ative o modo debug na integra\u00E7\u00E3o para acompanhar os logs";
interface IntegrationRowActionsProps {
    integration: Pick<IntegrationListItemDto, "debugMode">;
    onTest: () => void;
    onDebug: () => void;
    size?: "default" | "sm";
}
/** "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). */
export declare function IntegrationRowActions({ integration, onTest, onDebug, size }: IntegrationRowActionsProps): import("react").JSX.Element;
export {};
