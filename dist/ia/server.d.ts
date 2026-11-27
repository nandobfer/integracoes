import { a as IntegrationRoute, I as IntegrationServerAdapter } from '../adapter-C1RKi1R9.js';
export { AiStreamEvent, AiStreamRequest, AiUsage, PreparedModel, describeAiError, prepareModel, samplingOptions, streamAi } from '../modules/integrations/ia/ai/stream.js';
export { IaServerHooks, configureIaServer } from '../modules/integrations/ia/server-config.js';
import '../modules/core/crons.js';
import '../modules/core/schedule.js';
import '../modules/core/definition.js';
import '../modules/core/fields.js';
import '../modules/core/registry.js';
import '../modules/server/secret-box.js';
import '../modules/server/tester.js';
import '../modules/core/log-format.js';
import '../modules/server/store-types.js';
import 'ai';
import '../modules/integrations/ia/ai/providers.js';
import '../modules/integrations/ia/ai/provider-cost.js';
import '../modules/integrations/ia/features/ai/api-keys.js';
import 'zod';
import '../modules/integrations/ia/features/ai-billing/schemas.js';

/** Rotas da camada de IA (todas no hub). */
declare const AI_ROUTES: readonly IntegrationRoute[];
interface AiServerOptions {
    /** Rotas, rotinas e ganchos extras do hub (ex.: as features e os agentes do app). */
    hub?: Omit<IntegrationServerAdapter, "id" | "kind">;
    /** Extensões por provedor (ex.: rotas e testes extras do OpenCode no Opex). */
    providers?: Partial<Record<string, Omit<IntegrationServerAdapter, "id" | "kind">>>;
}
/** Adaptadores de servidor do hub, dos provedores fixos, dos customizados e das fontes de custo. */
declare function aiServerAdapters(options?: AiServerOptions): IntegrationServerAdapter[];
declare function aiCostServerAdapters(): IntegrationServerAdapter[];

export { AI_ROUTES, type AiServerOptions, aiCostServerAdapters, aiServerAdapters };
