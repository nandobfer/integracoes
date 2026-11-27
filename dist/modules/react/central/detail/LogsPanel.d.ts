import * as React from 'react';
import { RefObject } from 'react';
import { a as IntegrationId } from '../../../../definition-ELfpJZ_a.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import '../../../../fields-PhumHk9B.js';

interface LogsPanelProps {
    id: IntegrationId;
    visible: boolean;
    debugHeight: number | null | undefined;
    logsCardRef: RefObject<HTMLDivElement | null>;
    maximized: boolean;
    onMaximizedChange: (maximized: boolean) => void;
    onClose: () => void;
    /** `id` do painel, alvo do `aria-controls` do botão do título. */
    panelId: string;
}
/** Painel lateral de logs da integração (modo debug), sobre o `DebugLogsPanel` compartilhado. */
declare function LogsPanel({ id, visible, debugHeight, logsCardRef, maximized, onMaximizedChange, onClose, panelId }: LogsPanelProps): React.JSX.Element;

export { LogsPanel };
