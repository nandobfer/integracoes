import type { LanguageModel } from "ai";
import { type IntegrationTester } from "../../../server/tester";
import { type AiProviderKey } from "../ai/api-keys";
import { type AiCustomProviderId, type AiModelDto } from "../ai/providers";
import { type AiCustomModel, type AiCustomProviderDto } from "./pure";
export declare function invalidateCustomProviders(): void;
/** Provedores customizados (cache curto); também atualiza os nomes conhecidos de `getAiProvider`. */
export declare function listCustomProviders(): Promise<AiCustomProviderDto[]>;
export declare function getCustomProvider(slug: string): Promise<AiCustomProviderDto | null>;
/** Definições das integrações-filhas (`dynamicChildren` do hub de IA). */
export declare function customProviderDefinitions(): Promise<import("../../..").IntegrationDefinition[]>;
export declare function createCustomProvider(raw: unknown, actorId: string): Promise<AiCustomProviderDto>;
export declare function updateCustomProvider(slug: string, raw: unknown, actorId: string): Promise<AiCustomProviderDto>;
/**
 * Exclui o cadastro, a configuração e o chaveiro; o histórico de consumo é mantido. Nenhuma falha perde as chaves nem
 * deixa segredo sem tela:
 * - o cadastro sai primeiro; se isso falhar, nada mudou;
 * - depois sai a configuração (chaves cifradas); se isso falhar, o cadastro é reinserido igual (compensação) e o
 *   provedor volta à lista com as chaves, pronto para excluir de novo;
 * - se até a compensação falhar, a configuração fica guardada (as chaves não se perdem) e o slug fica reservado: um
 *   provedor novo com o mesmo nome ganha outro slug e nunca adota essas chaves (podem ser de outro endpoint).
 */
export declare function deleteCustomProvider(slug: string, actorId: string): Promise<void>;
/** Modelos do provedor: os do endpoint mais os manuais (o manual vence pelo rótulo). */
export declare function listCustomModels(providerId: AiCustomProviderId, signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
export interface CustomModelOptions {
    /** Usuário final da chamada informado pelo app (id cru); vence o gancho `endUserId`. */
    endUser?: string | null;
    /** Origem da geração (feature), repassada ao gancho. */
    origin?: string | null;
}
/**
 * Modelo da AI SDK (Chat Completions) com o rodízio das chaves em uso, ou sem autenticação. Com parâmetros extras ou o
 * identificador do usuário final ligados, o corpo de toda geração passa por `mergeCustomRequestBody` (OPE-251).
 */
export declare function createCustomModel(providerId: AiCustomProviderId, modelId: string, options?: CustomModelOptions): Promise<{
    model: LanguageModel;
    currentKeyId: () => string | null;
}>;
/** Custo de tabela pelo preço manual do modelo; `null` sem preço. */
export declare function customProviderCostUsd(providerId: AiCustomProviderId, modelId: string, inputTokens: number | null, outputTokens: number | null): Promise<number | null>;
/** Níveis de raciocínio aceitos (a AI SDK repassa `reasoning_effort` quando o servidor suporta). */
export declare const CUSTOM_REASONING_LEVELS: readonly ["low", "medium", "high"];
/** Teste de conexão: `GET /models` (404 aceita a lista manual) e a contagem de modelos. */
export declare const testCustomProvider: IntegrationTester;
/**
 * Mede o custo de cada passo pelo preço manual: lê o `usage` do `finish` (stream) ou da resposta
 * (generate) e acumula até `take()`, como o medidor do OpenCode Go.
 */
export declare function meterCustomModel(model: LanguageModel, model_: AiCustomModel | undefined): Promise<{
    model: LanguageModel;
    take: () => AiStepCostLike | null;
}>;
export interface AiStepCostLike {
    costUsd: number | null;
    billing: null;
}
/** Modelo manual cadastrado (preço) de um provedor customizado. */
export declare function customManualModel(providerId: AiCustomProviderId, modelId: string): Promise<AiCustomModel | undefined>;
