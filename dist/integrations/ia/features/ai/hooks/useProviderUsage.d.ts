import type { ProviderUsageSummary, UsageQuery } from "../provider-usage";
/** Consumo medido de um provedor (OpenCode ou provedor direto), com atualização por Pusher. */
export declare function useProviderUsage(provider: string, query: UsageQuery | null): import("@tanstack/react-query").UseQueryResult<ProviderUsageSummary, Error>;
