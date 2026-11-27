import * as _tanstack_react_query from '@tanstack/react-query';
import { a as UsageQuery } from '../../../../../../provider-usage-BpU20hmy.js';
import { a as CommandCodeUsageDto } from '../../../../../../types-OES_jGq2.js';
import 'zod';
import '../../../../../../types-DZhR78Dj.js';

/** Consumo da assinatura Command Code para o período e a chave do filtro; atualizado pelo evento da rotina. */
declare function useCommandCodeUsage(query: UsageQuery | null): _tanstack_react_query.UseQueryResult<CommandCodeUsageDto, Error>;
declare function useRefreshCommandCodeUsage(query: UsageQuery | null): _tanstack_react_query.UseMutationResult<CommandCodeUsageDto, Error, void, unknown>;
declare function useCommandCodeUsageRealtime(): void;

export { useCommandCodeUsage, useCommandCodeUsageRealtime, useRefreshCommandCodeUsage };
