import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import "./features/ai-billing/server/fx";
import type { IntegrationTester } from "../../server/tester";
/** Rotas da camada de IA (todas no hub "Provedores de IA"; o ponto de montagem continua `ai`, em `/api/ai/...`). */
export declare const AI_ROUTES: readonly IntegrationRoute[];
export interface AiServerOptions {
    /** Rotas, rotinas e ganchos extras do hub "Agentes" (ex.: as features e os agentes do app). */
    hub?: Omit<IntegrationServerAdapter, "id" | "kind">;
    /** Teste do hub "Agentes" (ex.: disponibilidade dos agentes ligados; `aiAgentsTester`). Sem ele, o hub não tem teste. */
    agentsTester?: IntegrationTester;
    /** Rotas, rotinas e ganchos extras do hub "Provedores de IA". */
    providersHub?: Omit<IntegrationServerAdapter, "id" | "kind">;
    /** Extensões por provedor (ex.: rotas e testes extras do OpenCode no Opex). */
    providers?: Partial<Record<string, Omit<IntegrationServerAdapter, "id" | "kind">>>;
}
/** Adaptadores de servidor dos dois hubs, dos provedores fixos e dos customizados. */
export declare function aiServerAdapters(options?: AiServerOptions): IntegrationServerAdapter[];
export declare function aiCostServerAdapters(): IntegrationServerAdapter[];
export { streamAi, prepareModel, samplingOptions, describeAiError, type AiStreamFile, type AiStreamRequest, type AiUsage, type AiStreamEvent, type PreparedModel } from "./ai/stream";
export { configureIaServer, type IaServerHooks } from "./server-config";
export { nativeWebTools, nativeWebFamily, nativeReadEvidence, type NativeWebTools, type NativeWebFamily, type NativeReadEvidence } from "./ai/native-web";
