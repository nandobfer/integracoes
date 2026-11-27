import type { UsageQuery } from "../../ai/provider-usage";
import type { CommandCodeUsageDto } from "../types";
/** Consumo da assinatura Command Code para o período e a chave do filtro; atualizado pelo evento da rotina. */
export declare function useCommandCodeUsage(query: UsageQuery | null): import("@tanstack/react-query").UseQueryResult<CommandCodeUsageDto, Error>;
export declare function useRefreshCommandCodeUsage(query: UsageQuery | null): import("@tanstack/react-query").UseMutationResult<CommandCodeUsageDto, Error, void, unknown>;
export declare function useCommandCodeUsageRealtime(): void;
