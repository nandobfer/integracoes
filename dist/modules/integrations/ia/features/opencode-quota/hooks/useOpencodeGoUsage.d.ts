import * as _tanstack_react_query from '@tanstack/react-query';
import { a as UsageQuery } from '../../../../../../provider-usage-BpU20hmy.js';
import { O as OpencodeGoUsageDto } from '../../../../../../go-types-CQ_27mpp.js';
import 'zod';
import '../../../../../../types-DZhR78Dj.js';

/** Consumo da assinatura OpenCode Go para o período e a chave do filtro; atualizado pelo evento da rotina. */
declare function useOpencodeGoUsage(query: UsageQuery | null): _tanstack_react_query.UseQueryResult<OpencodeGoUsageDto, Error>;
declare function useRefreshOpencodeGoUsage(query: UsageQuery | null): _tanstack_react_query.UseMutationResult<OpencodeGoUsageDto, Error, void, unknown>;
declare function useOpencodeGoUsageRealtime(): void;

export { useOpencodeGoUsage, useOpencodeGoUsageRealtime, useRefreshOpencodeGoUsage };
