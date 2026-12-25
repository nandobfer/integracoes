import type { LanguageModel, streamText } from "ai";
import { type AiProviderId } from "./providers";
import { type AiStepCost } from "./provider-cost";
/**
 * Geração em streaming pela Vercel AI SDK — SOMENTE servidor. Ponto único das features: nenhuma
 * feature fala com OpenCode, Gemini, Anthropic, OpenAI, DeepSeek, OpenCode Go, Command Code ou Vercel AI Gateway diretamente.
 */
export interface AiStreamRequest {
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
    /** OpenCode Go (`x-opencode-session`) e Command Code (`CommandCode-Session-Id`): id estável da conversa; ausente = um id novo por geração. */
    session?: string | null;
    signal?: AbortSignal;
    /** Contexto do painel de consumo: origem (feature) e referência. Ausente = não medir. */
    consumption?: {
        origin: string;
        subject?: string | null;
    };
    /** Arquivos junto do pedido (imagens e PDF), enviados como partes da mensagem; confira antes se o modelo lê. */
    files?: readonly AiStreamFile[];
    /**
     * Provedor customizado com o identificador do usuário final ligado: o id cru do usuário final desta chamada (a
     * biblioteca envia o SHA-256). Ausente = o gancho `endUserId` de `configureIaServer` ou o id de reserva do provedor.
     */
    endUser?: string | null;
}
export interface AiStreamFile {
    data: Uint8Array;
    mediaType: string;
    filename?: string;
}
export interface AiUsage {
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    /** Custo em USD informado pelo provedor (OpenCode; OpenCode Go = cobrado + cota). */
    costUsd: number | null;
}
/** Evento do stream entregue às features (e repassado ao navegador como NDJSON). */
export type AiStreamEvent = {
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
export interface PreparedModel {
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
export declare function prepareModel(request: Pick<AiStreamRequest, "provider" | "model" | "variant" | "agent" | "title" | "session" | "signal" | "endUser" | "consumption"> & {
    apiKeyId?: string | null; /** Com `apiKeyId`: exige o segredo já conferido por `checkOpencodeGoStep`. */
    credential?: string | null;
}): Promise<PreparedModel>;
/** Temperatura e máximo de tokens só nos provedores com amostragem. A Anthropic não aceita temperatura
 * com raciocínio ligado; nos modelos de raciocínio da OpenAI a AI SDK descarta o que não se aplica. */
export declare function samplingOptions(request: Pick<AiStreamRequest, "provider" | "variant" | "temperature" | "maxOutputTokens">): Pick<StreamTextOptions, "temperature" | "maxOutputTokens">;
export declare function describeAiError(error: unknown, provider?: AiProviderId, model?: string | null): string;
/** Gera em streaming; nunca lança — falhas viram um evento `error` final. */
export declare function streamAi(request: AiStreamRequest): AsyncGenerator<AiStreamEvent>;
export {};
