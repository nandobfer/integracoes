import * as React from 'react';
import { a as IntegrationListItemDto } from '../../../dto-Cl-HaLTZ.js';
import '../../../definition-ELfpJZ_a.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import '../../../fields-PhumHk9B.js';
import '../../../log-format-0j9xpxM5.js';

declare const DEBUG_DISABLED_REASON = "Ative o modo debug na integra\u00E7\u00E3o para acompanhar os logs";
interface IntegrationRowActionsProps {
    integration: Pick<IntegrationListItemDto, "debugMode">;
    onTest: () => void;
    onDebug: () => void;
    size?: "default" | "sm";
}
/** "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). */
declare function IntegrationRowActions({ integration, onTest, onDebug, size }: IntegrationRowActionsProps): React.JSX.Element;

export { DEBUG_DISABLED_REASON, IntegrationRowActions };
