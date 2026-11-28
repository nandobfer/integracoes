import { type QueryClient } from "@tanstack/react-query";
import type { IntegrationId } from "../../index";
import type { IntegrationUpdateInput } from "../../core/schemas";
import type { IntegrationDetailDto, IntegrationHealthDto, IntegrationListItemDto, RevealedSecretDto } from "../../core/dto";
export declare const INTEGRATIONS_QUERY_KEY = "integrations";
export declare const integrationsListKey: readonly ["integrations", "list"];
export declare const integrationDetailKey: (id: IntegrationId) => readonly ["integrations", "detail", string];
/** Com Pusher o status chega por evento; o polling fica só como rede de segurança. */
export declare const STATUS_POLL_REALTIME_MS = 60000;
/** Sem Pusher, o polling é o único canal de atualização do status. */
export declare const STATUS_POLL_FALLBACK_MS = 15000;
export declare function statusPollInterval(): number;
/** Mensagem de erro da API em pt-BR, com fallback. */
export declare function integrationErrorMessage(error: unknown, fallback: string): string;
/**
 * Aplica um status novo (ou parcial, ex.: só `checking`) no cache da lista e do detalhe, sem
 * nova requisição. Ignora resultados mais antigos que o já exibido.
 */
export declare function applyIntegrationHealth(queryClient: QueryClient, id: IntegrationId, patch: Partial<IntegrationHealthDto>): void;
export declare function useIntegrations(): import("@tanstack/react-query").UseQueryResult<IntegrationListItemDto[], Error>;
export declare function useIntegration(id: IntegrationId): import("@tanstack/react-query").UseQueryResult<IntegrationDetailDto, Error>;
/** Detalhe de várias integrações (mesma consulta e cache de `useIntegration`), na ordem dos ids. */
export declare function useIntegrationDetails(ids: readonly IntegrationId[]): import("@tanstack/react-query").UseQueryResult<IntegrationDetailDto, Error>[];
export declare function useUpdateIntegration(id: IntegrationId): import("@tanstack/react-query").UseMutationResult<IntegrationDetailDto, Error, IntegrationUpdateInput, unknown>;
/**
 * Valor salvo de um campo privado, buscado na hora (botão "Visualizar"). Fica fora do cache do TanStack Query de
 * propósito: o valor vive só no estado do campo enquanto ele está na tela.
 */
export declare function revealIntegrationSecret(id: IntegrationId, key: string): Promise<RevealedSecretDto>;
export interface CronJobRunResult {
    ok: boolean;
    message: string;
    durationMs: number;
}
/** "Executar agora" de uma rotina salva dos Crons. Atualiza o estado das rotinas ao terminar. */
export declare function useRunCronJob(integrationId?: IntegrationId): import("@tanstack/react-query").UseMutationResult<CronJobRunResult, Error, string, unknown>;
/** Nome da integração: da definição (registro do app ou recebida da API) ou da lista em cache. */
export declare function useIntegrationName(id: IntegrationId): string;
