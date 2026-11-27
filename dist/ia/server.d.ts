import { d as IntegrationRoute, a as IntegrationServerAdapter } from '../adapter-wSD2wstm.js';
import { LanguageModel, streamText } from 'ai';
import { A as AiProviderId, a as AiApiKeyProviderId } from '../api-keys-CrWlgzCG.js';
import '../definition-CqogNkQ0.js';
import '../registry-Bv9WFcqU.js';
import '../secret-box-CmUIpnom.js';
import '../log-format-CTL4yBIj.js';
import 'zod';

/**
 * Custo informado pelo provedor (módulo PURO). O OpenCode (sessão) põe o custo nos metadados do passo;
 * o OpenCode Go devolve no `usage` da resposta `cost` (cobrado em dinheiro, Extra Usage) e
 * `opencode: { billing_source, allowance, list_cost }` (allowance = dólares descontados da cota do Go).
 * Custo efetivo do Go = `cost + allowance` (decisão do dono na OPE-154).
 */
interface AiBilling {
    /** Origem da cobrança informada pelo Go (`go` = cota da assinatura). */
    source: string | null;
    /** Dólares descontados da cota da assinatura. */
    allowanceUsd: number | null;
    /** Preço de tabela do uso, independente de onde foi cobrado. */
    listCostUsd: number | null;
}
interface AiStepCost {
    costUsd: number | null;
    billing: AiBilling | null;
}

/**
 * Geração em streaming pela Vercel AI SDK — SOMENTE servidor. Ponto único das features: nenhuma
 * feature fala com OpenCode, Gemini, Anthropic, OpenAI, DeepSeek, OpenCode Go ou Command Code diretamente.
 */
interface AiStreamRequest {
    provider: AiProviderId;
    model: string;
    instructions: string;
    prompt: string;
    /** OpenCode: variante do modelo; Gemini: nível de thinking; Anthropic, OpenAI e DeepSeek: nível de raciocínio; OpenCode Go: esforço do modelo. */
    variant?: string | null;
    /** Só OpenCode. */
    agent?: string | null;
    /** Só provedores com amostragem (o OpenCode ignora). */
    temperature?: number | null;
    maxOutputTokens?: number | null;
    /** Título da sessão criada no OpenCode. */
    title?: string;
    /** OpenCode Go: id estável da conversa (`x-opencode-session`); ausente = um id novo por geração. */
    session?: string | null;
    signal?: AbortSignal;
    /** Contexto do painel de consumo: origem (feature) e referência. Ausente = não medir. */
    consumption?: {
        origin: string;
        subject?: string | null;
    };
}
interface AiUsage {
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    /** Custo em USD informado pelo provedor (OpenCode; OpenCode Go = cobrado + cota). */
    costUsd: number | null;
}
/** Evento do stream entregue às features (e repassado ao navegador como NDJSON). */
type AiStreamEvent = {
    type: "delta";
    text: string;
} | {
    type: "reasoning";
} | {
    type: "tool";
    id: string;
    name: string;
    state: "running" | "done" | "error";
} | {
    type: "notice";
    message: string;
} | {
    type: "done";
    finishReason: string;
    usage: AiUsage;
    durationMs: number;
} | {
    type: "error";
    message: string;
};
type StreamTextOptions = Parameters<typeof streamText>[0];
interface PreparedModel {
    model: LanguageModel;
    providerOptions?: StreamTextOptions["providerOptions"];
    /** Nível de raciocínio da AI SDK (Anthropic, OpenAI e DeepSeek). */
    reasoning?: StreamTextOptions["reasoning"];
    /**
     * Chave de API da geração (provedores diretos, OPE-155); `null` no OpenCode. Com o rodízio (OPE-179) é a
     * chave que respondeu por último (getter): leia no momento de registrar o consumo.
     */
    readonly apiKeyId: string | null;
    /** Custo do passo informado pelo provedor; lê e zera o que foi medido desde a última leitura. */
    takeStepCost: (providerMetadata: unknown) => AiStepCost | null;
    dispose: () => Promise<void>;
}
/** Modelo da AI SDK pronto para o provedor (exportado para o loop de ferramentas do Agente Opex). */
declare function prepareModel(request: Pick<AiStreamRequest, "provider" | "model" | "variant" | "agent" | "title" | "session" | "signal">): Promise<PreparedModel>;
/** Temperatura e máximo de tokens só nos provedores com amostragem. A Anthropic não aceita temperatura
 * com raciocínio ligado; nos modelos de raciocínio da OpenAI a AI SDK descarta o que não se aplica. */
declare function samplingOptions(request: Pick<AiStreamRequest, "provider" | "variant" | "temperature" | "maxOutputTokens">): Pick<StreamTextOptions, "temperature" | "maxOutputTokens">;
declare function describeAiError(error: unknown, provider?: AiProviderId, model?: string | null): string;
/** Gera em streaming; nunca lança — falhas viram um evento `error` final. */
declare function streamAi(request: AiStreamRequest): AsyncGenerator<AiStreamEvent>;

/**
 * Ganchos de servidor do subpath `/ia`, registrados pelo app ao montar o runtime (ex.: o Opex
 * sincroniza a chave principal com o Engramind quando ela muda).
 */
interface IaServerHooks {
    /** A chave principal de um provedor mudou (depois de gravada e auditada, fora da resposta). */
    onPrimaryKeyChanged?(provider: AiApiKeyProviderId, integrationId: string): Promise<void>;
}
declare function configureIaServer(next: IaServerHooks): void;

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

export { AI_ROUTES, type AiServerOptions, type AiStreamEvent, type AiStreamRequest, type AiUsage, type IaServerHooks, type PreparedModel, aiCostServerAdapters, aiServerAdapters, configureIaServer, describeAiError, prepareModel, samplingOptions, streamAi };
