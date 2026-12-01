import type { AiAgentSettings } from "./index";
/**
 * Geração de texto de um agente (SOMENTE servidor): roda a corrente de modelos da configuração do agente (principal +
 * reservas) pelo `streamAi` do core e devolve o texto inteiro, com o consumo registrado na origem do agente. Usada
 * pelos agentes que respondem em JSON (landing e termos); `parseJsonAnswer` lê a resposta.
 */
export interface AgentTextFile {
    data: Uint8Array;
    mediaType: string;
    filename: string;
}
export interface AgentTextInput {
    /** Origem do consumo (`feature` gravado, ex.: a chave da configuração do agente). */
    agentKey: string;
    settings: Pick<AiAgentSettings, "provider" | "model" | "variant" | "agent" | "temperature" | "maxOutputTokens" | "fallbacks">;
    instructions: string;
    prompt: string;
    files?: AgentTextFile[];
    signal: AbortSignal;
    /** Assunto do consumo e título da sessão no provedor. */
    subject: string;
    title: string;
}
/** Texto inteiro do agente pela corrente de modelos (`502 AI_FAILED` quando nenhum modelo respondeu). */
export declare function runAgentText(input: AgentTextInput): Promise<string>;
/**
 * Objeto JSON da resposta (aceita cercas de código e texto em volta). Tenta primeiro o objeto mais externo do texto
 * inteiro (um texto em Markdown dentro do JSON pode ter cercas de código próprias) e depois o conteúdo da primeira cerca.
 */
export declare function parseJsonAnswer(text: string): unknown;
/** JSON Schema de um schema Zod para o formato da resposta nas instruções (vazio se não converter). */
export declare function jsonSchemaOf(schema: unknown, io?: "input" | "output"): unknown;
