import { JevUsageQuery, JevUsageSummary } from '../jev-usage.js';
import 'zod/v4/core';
import 'zod';
import '../provider-usage.js';
import '../../../config.js';

/** Agrega apenas logs JEV retidos; métricas desconhecidas não viram zeros medidos. */
declare function getJevUsage(query: JevUsageQuery): Promise<JevUsageSummary>;

export { getJevUsage };
