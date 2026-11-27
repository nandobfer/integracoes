import { a as IntegrationId } from '../../../definition-ELfpJZ_a.js';
import { c as IntegrationTestEvent } from '../../../dto-Cl-HaLTZ.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import '../../../fields-PhumHk9B.js';
import '../../../log-format-0j9xpxM5.js';

type TestStreamState = "idle" | "running" | "ok" | "error";
/** Converte um corpo NDJSON parcial em eventos, devolvendo o resto incompleto. */
declare function parseNdjsonChunk<T = IntegrationTestEvent>(buffer: string): {
    events: T[];
    rest: string;
};
/**
 * Executa `POST /api/integrations/[id]/test` e entrega cada evento assim que chega, para o
 * modal anexar linhas ao terminal em tempo real.
 */
declare function useIntegrationTestStream(id: IntegrationId, onEvent: (event: IntegrationTestEvent) => void): {
    state: TestStreamState;
    start: () => Promise<void>;
    cancel: () => void;
};

export { type TestStreamState, parseNdjsonChunk, useIntegrationTestStream };
