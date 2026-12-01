import { type StoredCronJobState, type StoredIntegrationStatus } from "./persistence";
import { type IntegrationDefinition } from "../core/definition";
import type { CronJobConfig } from "../core/crons";
import type { IntegrationLogLine } from "../core/log-format";
import type { IntegrationUpdateInput } from "../core/schemas";
import { type CronJobStateDto, type IntegrationCapabilities, type IntegrationDetailDto, type IntegrationHealthDto, type IntegrationListItemDto, type RevealedSecretDto } from "../core/dto";
import { type IntegrationPermissionCheck } from "./runtime";
export declare const INTEGRATION_AUDIT_ENTITY = "Integracao";
export declare class IntegrationUpdateError extends Error {
    readonly status: 400 | 404 | 409;
    constructor(message: string, status?: 400 | 404 | 409);
}
/**
 * Marcação de "em andamento" vale só dentro do limite do teste (+ folga): se a instância cair
 * no meio, a bolinha não fica girando para sempre.
 */
export declare const RUNNING_STALE_MS = 75000;
export declare function toHealth(status: StoredIntegrationStatus | null | undefined, now?: number): IntegrationHealthDto;
/** A integração tem teste de conexão (o adaptador de servidor dela declara `tester`). */
export declare function isIntegrationTestable(def: Pick<IntegrationDefinition, "id" | "kind">): boolean;
/** Saúde exibida: sem teste de conexão, sempre o estado neutro (um `error` antigo gravado não vale mais). */
export declare function healthOf(def: Pick<IntegrationDefinition, "id" | "kind">, status: StoredIntegrationStatus | null | undefined, now?: number): IntegrationHealthDto;
/** Ações liberadas na integração (sem verificador do app, tudo liberado). */
export declare function capabilitiesOf(def: IntegrationDefinition, check?: IntegrationPermissionCheck): IntegrationCapabilities;
/** Lista das integrações; com o verificador do app, só as que quem pediu pode ver. */
export declare function listIntegrations(check?: IntegrationPermissionCheck): Promise<IntegrationListItemDto[]>;
export declare function toCronStateDto(state: StoredCronJobState, now?: number): CronJobStateDto;
/**
 * Rotinas cujo `nextRunAt` precisa ser recalculado ao salvar: ativas e (novas, religadas ou
 * com agendamento alterado). Desativadas ficam de fora — recalculam ao serem religadas.
 */
export declare function jobsToReschedule(previous: CronJobConfig[], next: CronJobConfig[]): CronJobConfig[];
export declare function getIntegrationDetail(id: string, check?: IntegrationPermissionCheck): Promise<IntegrationDetailDto>;
/**
 * Aplica o PATCH. Segredos: `set` cifra, `clear` grava `null` (desliga, sem voltar ao ambiente),
 * ausente mantém. A auditoria registra QUAIS segredos mudaram, nunca os valores.
 */
export declare function updateIntegration(id: string, input: IntegrationUpdateInput, actorId: string, check?: IntegrationPermissionCheck): Promise<IntegrationDetailDto>;
/**
 * Valor salvo de um campo privado em texto claro (botão "Visualizar" da tela), vindo do banco ou do ambiente.
 * Chaveiro e segredos gerenciados pela configuração automática nunca são revelados. A auditoria registra quem
 * revelou, qual campo e a origem — nunca o valor; o log também não leva o valor.
 */
export declare function revealIntegrationSecret(id: string, key: string, actorId: string): Promise<RevealedSecretDto>;
/** Ações de uma integração ao ser ativada. Falha no gancho não desfaz a ativação. */
export declare function runIntegrationEnableHook(def: IntegrationDefinition, actorId: string): Promise<void>;
export declare function listIntegrationLogs(id: string, options?: {
    after?: Date;
    limit?: number;
    scope?: string;
}): Promise<IntegrationLogLine[]>;
