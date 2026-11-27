import { IntegrationDefinition } from '../core/definition.js';
import { CronJobConfig } from '../core/crons.js';
import { IntegrationLogLine } from '../core/log-format.js';
import { IntegrationUpdateInput } from '../core/schemas.js';
import { IntegrationDetailDto, IntegrationListItemDto, CronJobStateDto, IntegrationHealthDto } from '../core/dto.js';
import { ICronJobState, IIntegrationStatus } from '../mongoose/core-models.js';
import '../core/fields.js';
import '../core/schedule.js';
import 'zod';
import 'mongoose';
import './secret-box.js';

declare const INTEGRATION_AUDIT_ENTITY = "Integracao";
declare class IntegrationUpdateError extends Error {
    readonly status: 400 | 409;
    constructor(message: string, status?: 400 | 409);
}
/**
 * Marcação de "em andamento" vale só dentro do limite do teste (+ folga): se a instância cair
 * no meio, a bolinha não fica girando para sempre.
 */
declare const RUNNING_STALE_MS = 75000;
declare function toHealth(status: Pick<IIntegrationStatus, "status" | "latencyMs" | "message" | "checkedAt" | "source" | "runningSince"> | null | undefined, now?: number): IntegrationHealthDto;
declare function listIntegrations(): Promise<IntegrationListItemDto[]>;
declare function toCronStateDto(state: ICronJobState, now?: number): CronJobStateDto;
/**
 * Rotinas cujo `nextRunAt` precisa ser recalculado ao salvar: ativas e (novas, religadas ou
 * com agendamento alterado). Desativadas ficam de fora — recalculam ao serem religadas.
 */
declare function jobsToReschedule(previous: CronJobConfig[], next: CronJobConfig[]): CronJobConfig[];
declare function getIntegrationDetail(id: string): Promise<IntegrationDetailDto>;
/**
 * Aplica o PATCH. Segredos: `set` cifra, `clear` grava `null` (desliga, sem voltar ao ambiente),
 * ausente mantém. A auditoria registra QUAIS segredos mudaram, nunca os valores.
 */
declare function updateIntegration(id: string, input: IntegrationUpdateInput, actorId: string): Promise<IntegrationDetailDto>;
/** Ações de uma integração ao ser ativada. Falha no gancho não desfaz a ativação. */
declare function runIntegrationEnableHook(def: IntegrationDefinition, actorId: string): Promise<void>;
declare function listIntegrationLogs(id: string, options?: {
    after?: Date;
    limit?: number;
    scope?: string;
}): Promise<IntegrationLogLine[]>;

export { INTEGRATION_AUDIT_ENTITY, IntegrationUpdateError, RUNNING_STALE_MS, getIntegrationDetail, jobsToReschedule, listIntegrationLogs, listIntegrations, runIntegrationEnableHook, toCronStateDto, toHealth, updateIntegration };
