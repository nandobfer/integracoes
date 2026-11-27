import type { ReactNode, RefObject } from "react";
interface DebugLogsPanelProps {
    visible: boolean;
    debugHeight?: number | null;
    logsCardRef?: RefObject<HTMLDivElement | null>;
    /** `id` do painel, alvo do `aria-controls` do botão do título. */
    panelId: string;
    testId?: string;
    /** O terminal (ex.: `IntegrationDebugConsole`). */
    children: ReactNode;
}
/**
 * Coluna lateral de logs (integrações e outras fontes do app), aberta pelo botão de debug do título, fixa na área
 * visível. O `aside` fica na grade como placeholder; maximizar redimensiona só o Card.
 */
export declare function DebugLogsPanel({ visible, debugHeight, logsCardRef, panelId, testId, children }: DebugLogsPanelProps): import("react").JSX.Element;
export {};
