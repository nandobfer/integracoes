import type { JevUsageQuery, JevUsageSummary } from "../jev-usage";
/** Agrega apenas logs JEV retidos; métricas desconhecidas não viram zeros medidos. */
export declare function getJevUsage(query: JevUsageQuery): Promise<JevUsageSummary>;
