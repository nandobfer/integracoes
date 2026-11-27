import type { IntegrationId } from "../../index";
import type { IntegrationTestEvent } from "../../core/dto";
export type TestStreamState = "idle" | "running" | "ok" | "error";
/** Converte um corpo NDJSON parcial em eventos, devolvendo o resto incompleto. */
export declare function parseNdjsonChunk<T = IntegrationTestEvent>(buffer: string): {
    events: T[];
    rest: string;
};
/**
 * Executa `POST /api/integrations/[id]/test` e entrega cada evento assim que chega, para o
 * modal anexar linhas ao terminal em tempo real.
 */
export declare function useIntegrationTestStream(id: IntegrationId, onEvent: (event: IntegrationTestEvent) => void): {
    state: TestStreamState;
    start: () => Promise<void>;
    cancel: () => void;
};
