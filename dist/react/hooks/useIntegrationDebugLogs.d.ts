import { type IntegrationId } from "../../index";
import type { IntegrationLogLine } from "../../core/log-format";
export type { DebugStreamMode } from "./useDebugLogStream";
/**
 * Logs de debug de uma integração: carga inicial do Mongo (48h) + tempo real pelo Pusher
 * quando disponível. Sem Pusher (ou para a própria integração Pusher, que não se
 * retransmite), o modo é `manual` e a tela oferece "Atualizar".
 */
export declare function useIntegrationDebugLogs(id: IntegrationId, options: {
    enabled: boolean;
    onLines: (lines: IntegrationLogLine[], reset: boolean) => void;
    scope?: string;
}): {
    mode: import("./useDebugLogStream").DebugStreamMode;
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
    reload: () => Promise<void>;
};
