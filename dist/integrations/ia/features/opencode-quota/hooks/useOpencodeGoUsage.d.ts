import type { UsageQuery } from "../../ai/provider-usage";
import type { OpencodeGoUsageDto } from "../go-types";
/** Consumo da assinatura OpenCode Go para o período e a chave do filtro; atualizado pelo evento da rotina. */
export declare function useOpencodeGoUsage(query: UsageQuery | null): import("@tanstack/react-query").UseQueryResult<OpencodeGoUsageDto, Error>;
export declare function useRefreshOpencodeGoUsage(query: UsageQuery | null): import("@tanstack/react-query").UseMutationResult<OpencodeGoUsageDto, Error, void, unknown>;
export declare function useOpencodeGoUsageRealtime(): void;
