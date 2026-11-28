import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import "./features/ai-billing/server/fx";
/** Rotas da camada de IA (todas no hub). */
export declare const AI_ROUTES: readonly IntegrationRoute[];
export interface AiServerOptions {
    /** Rotas, rotinas e ganchos extras do hub (ex.: as features e os agentes do app). */
    hub?: Omit<IntegrationServerAdapter, "id" | "kind">;
    /** Extensões por provedor (ex.: rotas e testes extras do OpenCode no Opex). */
    providers?: Partial<Record<string, Omit<IntegrationServerAdapter, "id" | "kind">>>;
}
/** Adaptadores de servidor do hub, dos provedores fixos, dos customizados e das fontes de custo. */
export declare function aiServerAdapters(options?: AiServerOptions): IntegrationServerAdapter[];
export declare function aiCostServerAdapters(): IntegrationServerAdapter[];
export { streamAi, prepareModel, samplingOptions, describeAiError, type AiStreamRequest, type AiUsage, type AiStreamEvent, type PreparedModel } from "./ai/stream";
export { configureIaServer, type IaServerHooks } from "./server-config";
