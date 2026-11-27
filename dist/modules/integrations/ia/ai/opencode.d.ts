import { type OpencodeProvider } from "ai-sdk-provider-opencode-sdk";
import type { AiAgentDto, AiModelDto, AiSkillDto } from "./providers";
export interface OpencodeConnection {
    baseUrl: string;
    headers: Record<string, string>;
    directory?: string;
}
export declare function getOpencodeConnection(): Promise<OpencodeConnection>;
/** GET numa rota do servidor; erros viram mensagens acionáveis em pt-BR. */
export declare function opencodeGet<T>(path: string, signal?: AbortSignal, connection?: OpencodeConnection): Promise<T>;
interface OpencodeModelRaw {
    id: string;
    providerID: string;
    name?: string;
    enabled?: boolean;
    status?: string;
    variants?: {
        id: string;
    }[];
    cost?: {
        input?: number;
        output?: number;
        tier?: unknown;
    }[];
    limit?: {
        context?: number;
    };
}
export declare function toOpencodeModel(raw: OpencodeModelRaw): AiModelDto;
export declare function listOpencodeModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/** Agentes que podem conduzir uma sessão (primários e visíveis). */
export declare function listOpencodeAgents(signal?: AbortSignal): Promise<AiAgentDto[]>;
/** Skills instaladas no servidor (globais + as do diretório da integração), sem o conteúdo. */
export declare function listOpencodeSkills(signal?: AbortSignal): Promise<AiSkillDto[]>;
export declare function getOpencodeInfo(signal?: AbortSignal): Promise<{
    version: string;
}>;
/** Provider da Vercel AI SDK para uma chamada; descarte com `dispose()` ao terminar. */
export declare function createOpencodeProvider(): Promise<{
    provider: OpencodeProvider;
    directory?: string;
}>;
export {};
