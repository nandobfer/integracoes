import { IntegrationDefinition } from '../../../core/definition.js';
import { LanguageModel } from 'ai';
import { IntegrationTester } from '../../../server/tester.js';
import { AiProviderKey } from '../ai/api-keys.js';
import { AiCustomProviderId, AiModelDto } from '../ai/providers.js';
import { AiCustomProviderDto, AiCustomModel } from './pure.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';
import '../../../core/log-format.js';
import '../ai/errors.js';
import '../ai/key-rotation.js';
import 'zod';

declare function invalidateCustomProviders(): void;
/** Provedores customizados (cache curto); também atualiza os nomes conhecidos de `getAiProvider`. */
declare function listCustomProviders(): Promise<AiCustomProviderDto[]>;
declare function getCustomProvider(slug: string): Promise<AiCustomProviderDto | null>;
/** Definições das integrações-filhas (`dynamicChildren` do hub de IA). */
declare function customProviderDefinitions(): Promise<IntegrationDefinition[]>;
declare function createCustomProvider(raw: unknown, actorId: string): Promise<AiCustomProviderDto>;
declare function updateCustomProvider(slug: string, raw: unknown, actorId: string): Promise<AiCustomProviderDto>;
/** Exclui o cadastro, a configuração e o chaveiro; o histórico de consumo é mantido. */
declare function deleteCustomProvider(slug: string, actorId: string): Promise<void>;
/** Modelos do provedor: os do endpoint mais os manuais (o manual vence pelo rótulo). */
declare function listCustomModels(providerId: AiCustomProviderId, signal?: AbortSignal, key?: AiProviderKey): Promise<AiModelDto[]>;
/** Modelo da AI SDK (Chat Completions) com o rodízio das chaves em uso, ou sem autenticação. */
declare function createCustomModel(providerId: AiCustomProviderId, modelId: string): Promise<{
    model: LanguageModel;
    currentKeyId: () => string | null;
}>;
/** Custo de tabela pelo preço manual do modelo; `null` sem preço. */
declare function customProviderCostUsd(providerId: AiCustomProviderId, modelId: string, inputTokens: number | null, outputTokens: number | null): Promise<number | null>;
/** Níveis de raciocínio aceitos (a AI SDK repassa `reasoning_effort` quando o servidor suporta). */
declare const CUSTOM_REASONING_LEVELS: readonly ["low", "medium", "high"];
/** Teste de conexão: `GET /models` (404 aceita a lista manual) e a contagem de modelos. */
declare const testCustomProvider: IntegrationTester;
/**
 * Mede o custo de cada passo pelo preço manual: lê o `usage` do `finish` (stream) ou da resposta
 * (generate) e acumula até `take()`, como o medidor do OpenCode Go.
 */
declare function meterCustomModel(model: LanguageModel, model_: AiCustomModel | undefined): Promise<{
    model: LanguageModel;
    take: () => AiStepCostLike | null;
}>;
interface AiStepCostLike {
    costUsd: number | null;
    billing: null;
}
/** Modelo manual cadastrado (preço) de um provedor customizado. */
declare function customManualModel(providerId: AiCustomProviderId, modelId: string): Promise<AiCustomModel | undefined>;

export { type AiStepCostLike, CUSTOM_REASONING_LEVELS, createCustomModel, createCustomProvider, customManualModel, customProviderCostUsd, customProviderDefinitions, deleteCustomProvider, getCustomProvider, invalidateCustomProviders, listCustomModels, listCustomProviders, meterCustomModel, testCustomProvider, updateCustomProvider };
