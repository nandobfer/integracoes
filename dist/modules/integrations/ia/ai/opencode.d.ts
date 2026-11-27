import { OpencodeProvider } from 'ai-sdk-provider-opencode-sdk';
import { AiAgentDto, AiModelDto, AiSkillDto } from './providers.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

interface OpencodeConnection {
    baseUrl: string;
    headers: Record<string, string>;
    directory?: string;
}
declare function getOpencodeConnection(): Promise<OpencodeConnection>;
/** GET numa rota do servidor; erros viram mensagens acionáveis em pt-BR. */
declare function opencodeGet<T>(path: string, signal?: AbortSignal, connection?: OpencodeConnection): Promise<T>;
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
declare function toOpencodeModel(raw: OpencodeModelRaw): AiModelDto;
declare function listOpencodeModels(signal?: AbortSignal): Promise<AiModelDto[]>;
/** Agentes que podem conduzir uma sessão (primários e visíveis). */
declare function listOpencodeAgents(signal?: AbortSignal): Promise<AiAgentDto[]>;
/** Skills instaladas no servidor (globais + as do diretório da integração), sem o conteúdo. */
declare function listOpencodeSkills(signal?: AbortSignal): Promise<AiSkillDto[]>;
declare function getOpencodeInfo(signal?: AbortSignal): Promise<{
    version: string;
}>;
/** Provider da Vercel AI SDK para uma chamada; descarte com `dispose()` ao terminar. */
declare function createOpencodeProvider(): Promise<{
    provider: OpencodeProvider;
    directory?: string;
}>;

export { type OpencodeConnection, createOpencodeProvider, getOpencodeConnection, getOpencodeInfo, listOpencodeAgents, listOpencodeModels, listOpencodeSkills, opencodeGet, toOpencodeModel };
