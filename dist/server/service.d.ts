import { type IntegrationDefinition } from "../core/definition";
import type { CronJobConfig } from "../core/crons";
import type { IntegrationLogLine } from "../core/log-format";
import type { IntegrationUpdateInput } from "../core/schemas";
import type { CronJobStateDto, IntegrationDetailDto, IntegrationHealthDto, IntegrationListItemDto } from "../core/dto";
import type { IIntegrationStatus, ICronJobState } from "../mongoose/core-models";
export declare const INTEGRATION_AUDIT_ENTITY = "Integracao";
export declare class IntegrationUpdateError extends Error {
    readonly status: 400 | 409;
    constructor(message: string, status?: 400 | 409);
}
/**
 * Marcação de "em andamento" vale só dentro do limite do teste (+ folga): se a instância cair
 * no meio, a bolinha não fica girando para sempre.
 */
export declare const RUNNING_STALE_MS = 75000;
export declare function toHealth(status: Pick<IIntegrationStatus, "status" | "latencyMs" | "message" | "checkedAt" | "source" | "runningSince"> | null | undefined, now?: number): IntegrationHealthDto;
export declare function listIntegrations(): Promise<IntegrationListItemDto[]>;
export declare function toCronStateDto(state: ICronJobState, now?: number): CronJobStateDto;
/**
 * Rotinas cujo `nextRunAt` precisa ser recalculado ao salvar: ativas e (novas, religadas ou
 * com agendamento alterado). Desativadas ficam de fora — recalculam ao serem religadas.
 */
export declare function jobsToReschedule(previous: CronJobConfig[], next: CronJobConfig[]): CronJobConfig[];
export declare function getIntegrationDetail(id: string): Promise<IntegrationDetailDto>;
/**
 * Aplica o PATCH. Segredos: `set` cifra, `clear` grava `null` (desliga, sem voltar ao ambiente),
 * ausente mantém. A auditoria registra QUAIS segredos mudaram, nunca os valores.
 */
export declare function updateIntegration(id: string, input: IntegrationUpdateInput, actorId: string): Promise<IntegrationDetailDto>;
/** Ações de uma integração ao ser ativada. Falha no gancho não desfaz a ativação. */
export declare function runIntegrationEnableHook(def: IntegrationDefinition, actorId: string): Promise<void>;
export declare function listIntegrationLogs(id: string, options?: {
    after?: Date;
    limit?: number;
    scope?: string;
}): Promise<IntegrationLogLine[]>;
