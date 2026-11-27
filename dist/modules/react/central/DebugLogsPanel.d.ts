import * as React from 'react';
import { RefObject, ReactNode } from 'react';

interface DebugLogsPanelProps {
    visible: boolean;
    debugHeight?: number | null;
    logsCardRef?: RefObject<HTMLDivElement | null>;
    /** `id` do painel, alvo do `aria-controls` do botão do título. */
    panelId: string;
    testId?: string;
    /** O terminal (`IntegrationDebugConsole`, `PluginDebugConsole`). */
    children: ReactNode;
}
/**
 * Coluna lateral de logs (integrações e plugins), aberta pelo botão de debug do título, fixa na área
 * visível. O `aside` fica na grade como placeholder; maximizar redimensiona só o Card.
 */
declare function DebugLogsPanel({ visible, debugHeight, logsCardRef, panelId, testId, children }: DebugLogsPanelProps): React.JSX.Element;

export { DebugLogsPanel };
