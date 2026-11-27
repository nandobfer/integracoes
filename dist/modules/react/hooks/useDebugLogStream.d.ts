import { a as IntegrationLogLine } from '../../../log-format-0j9xpxM5.js';

type DebugStreamMode = "realtime" | "manual";
interface DebugLogStreamSource {
    /** Busca as linhas gravadas: a carga inicial (`after` vazio) ou as novas desde a última. */
    fetch: (params: {
        after?: string;
        limit: number;
    }) => Promise<IntegrationLogLine[]>;
    /** Canal privado e evento do tempo real (`{ entries }`); `null` = só "Atualizar". */
    realtime: {
        channel: string;
        event: string;
    } | null;
    /** Filtro das linhas que chegam pelo tempo real (ex.: escopo). */
    accept?: (line: IntegrationLogLine) => boolean;
    /** Muda quando a fonte muda (refaz a carga). */
    key: string;
}
/**
 * Logs de debug de qualquer fonte (integrações, plugins): carga inicial do banco, "Atualizar" pelo
 * que chegou desde a última linha e tempo real pelo Pusher quando disponível. Linhas repetidas
 * (mesma data, instância, nível e texto) são descartadas.
 */
declare function useDebugLogStream(source: DebugLogStreamSource, options: {
    enabled: boolean;
    onLines: (lines: IntegrationLogLine[], reset: boolean) => void;
}): {
    mode: DebugStreamMode;
    loading: boolean;
    error: string | null;
    refresh: () => Promise<void>;
    reload: () => Promise<void>;
};

export { type DebugLogStreamSource, type DebugStreamMode, useDebugLogStream };
