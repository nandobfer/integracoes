import { DebugStreamMode } from './useDebugLogStream.js';
import { a as IntegrationId } from '../../../definition-ELfpJZ_a.js';
import { a as IntegrationLogLine } from '../../../log-format-0j9xpxM5.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import '../../../fields-PhumHk9B.js';

/**
 * Logs de debug de uma integração: carga inicial do Mongo (48h) + tempo real pelo Pusher
 * quando disponível. Sem Pusher (ou para a própria integração Pusher, que não se
 * retransmite), o modo é `manual` e a tela oferece "Atualizar".
 */
declare function useIntegrationDebugLogs(id: IntegrationId, options: {
    enabled: boolean;
    onLines: (lines: IntegrationLogLine[], reset: boolean) => void;
    scope?: string;
}): {
    mode: DebugStreamMode;
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
    reload: () => Promise<void>;
};

export { DebugStreamMode, useIntegrationDebugLogs };
