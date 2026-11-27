import { OpencodeUsageQuery, OpencodeUsageSummary } from '../opencode-usage.js';
import 'zod/v4/core';
import 'zod';
import '../provider-usage.js';
import '../../../config.js';

/**
 * Consumo do OpenCode por origem (feature de IA, refinamento ou mesa), restrito ao período.
 * Mesmo agregador e mesmo contrato (`rows`) do painel dos provedores diretos; `coverageFrom`
 * mostra desde quando há medição.
 */
declare function getOpencodeUsage(query: OpencodeUsageQuery): Promise<OpencodeUsageSummary>;

export { getOpencodeUsage };
