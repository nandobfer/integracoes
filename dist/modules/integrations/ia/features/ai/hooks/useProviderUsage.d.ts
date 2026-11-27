import * as _tanstack_react_query from '@tanstack/react-query';
import { a as UsageQuery, c as ProviderUsageSummary } from '../../../../../../provider-usage-BpU20hmy.js';
import 'zod';

/** Consumo medido de um provedor (OpenCode ou provedor direto), com atualização por Pusher. */
declare function useProviderUsage(provider: string, query: UsageQuery | null): _tanstack_react_query.UseQueryResult<ProviderUsageSummary, Error>;

export { useProviderUsage };
