import { OpenCode } from '@opencode/client';
import { OpencodeConnection } from './opencode.js';
import 'ai-sdk-provider-opencode-sdk';
import './providers.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/**
 * Cliente oficial do OpenCode 2.x (`@opencode/client`) — SOMENTE servidor. Usado pelas sessões
 * longas do desenvolvimento agêntico, que precisam do que o `streamAi` não oferece: retomar a mesma
 * sessão, trocar agente/modelo entre etapas, responder permissões e perguntas, interromper, mover a
 * sessão e executar comandos de verificação (`shell`). Gerações curtas continuam no `streamAi`.
 */
type OpencodeClient = ReturnType<typeof OpenCode.make>;
declare function getOpencodeClient(connection?: OpencodeConnection): Promise<OpencodeClient>;
interface OpencodeShellResult {
    exitCode: number | null;
    status: string;
    output: string;
}
/**
 * Executa um comando na máquina do OpenCode (no diretório informado) e espera terminar. Usado nos
 * testes da central (git, gh, docker) — nunca com texto vindo de terceiros.
 */
declare function runOpencodeShell(client: OpencodeClient, directory: string, command: string, options?: {
    timeoutMs?: number;
    signal?: AbortSignal;
}): Promise<OpencodeShellResult>;

export { type OpencodeClient, type OpencodeShellResult, getOpencodeClient, runOpencodeShell };
