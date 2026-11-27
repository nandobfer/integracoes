import * as _tanstack_react_query from '@tanstack/react-query';
import { QueryClient } from '@tanstack/react-query';
import { a as IntegrationId } from '../../../definition-ELfpJZ_a.js';
import { I as IntegrationUpdateInput } from '../../../schemas-DqR1QC9L.js';
import { b as IntegrationHealthDto, I as IntegrationDetailDto, a as IntegrationListItemDto } from '../../../dto-Cl-HaLTZ.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import '../../../fields-PhumHk9B.js';
import 'zod';
import '../../../log-format-0j9xpxM5.js';

declare const INTEGRATIONS_QUERY_KEY = "integrations";
declare const integrationsListKey: readonly ["integrations", "list"];
declare const integrationDetailKey: (id: IntegrationId) => readonly ["integrations", "detail", string];
/** Com Pusher o status chega por evento; o polling fica só como rede de segurança. */
declare const STATUS_POLL_REALTIME_MS = 60000;
/** Sem Pusher, o polling é o único canal de atualização do status. */
declare const STATUS_POLL_FALLBACK_MS = 15000;
declare function statusPollInterval(): number;
/** Mensagem de erro da API em pt-BR, com fallback. */
declare function integrationErrorMessage(error: unknown, fallback: string): string;
/**
 * Aplica um status novo (ou parcial, ex.: só `checking`) no cache da lista e do detalhe, sem
 * nova requisição. Ignora resultados mais antigos que o já exibido.
 */
declare function applyIntegrationHealth(queryClient: QueryClient, id: IntegrationId, patch: Partial<IntegrationHealthDto>): void;
declare function useIntegrations(): _tanstack_react_query.UseQueryResult<IntegrationListItemDto[], Error>;
declare function useIntegration(id: IntegrationId): _tanstack_react_query.UseQueryResult<IntegrationDetailDto, Error>;
declare function useUpdateIntegration(id: IntegrationId): _tanstack_react_query.UseMutationResult<IntegrationDetailDto, Error, IntegrationUpdateInput, unknown>;
interface CronJobRunResult {
    ok: boolean;
    message: string;
    durationMs: number;
}
/** "Executar agora" de uma rotina salva dos Crons. Atualiza o estado das rotinas ao terminar. */
declare function useRunCronJob(integrationId?: IntegrationId): _tanstack_react_query.UseMutationResult<CronJobRunResult, Error, string, unknown>;
/** Nome da integração: da definição (registro do app ou recebida da API) ou da lista em cache. */
declare function useIntegrationName(id: IntegrationId): string;

export { type CronJobRunResult, INTEGRATIONS_QUERY_KEY, STATUS_POLL_FALLBACK_MS, STATUS_POLL_REALTIME_MS, applyIntegrationHealth, integrationDetailKey, integrationErrorMessage, integrationsListKey, statusPollInterval, useIntegration, useIntegrationName, useIntegrations, useRunCronJob, useUpdateIntegration };
