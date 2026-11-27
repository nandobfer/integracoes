import { AiSkillDto } from './providers.js';
import { OpencodeSkillRaw } from './opencode-skills.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/** Intervalo entre leituras enquanto o diretório carrega as skills. */
declare const SKILL_LIST_RETRY_MS = 300;
/** Leituras no máximo (≈ 4 s de espera com o intervalo acima). */
declare const SKILL_LIST_MAX_ATTEMPTS = 14;
/** Leituras iguais e não vazias seguidas que contam como lista completa. */
declare const SKILL_LIST_STABLE_READS = 4;
/** O mínimo do client do OpenCode que a listagem usa (facilita o mock nos testes). */
interface OpencodeSkillLister {
    skill: {
        list: (input: {
            location: {
                directory: string;
            };
        }) => Promise<{
            location?: {
                directory?: string;
            };
            data?: OpencodeSkillRaw[];
        }>;
    };
}
interface SkillListAt {
    skills: AiSkillDto[];
    /** Diretório que o OpenCode respondeu ter consultado. */
    directory: string;
    attempts: number;
}
/**
 * Skills de um diretório, esperando o OpenCode terminar de carregá-las. Um diretório "frio" (aberto
 * agora ou recarregado) responde primeiro sem nenhuma skill, depois só as nativas e só então a lista
 * completa (OPE-158). Para assim que todas as `want` aparecem; se alguma não aparece, quando a lista
 * fica igual e não vazia por `SKILL_LIST_STABLE_READS` leituras; no limite, devolve a última lida. Sem
 * `want`, nada a esperar: uma leitura só. Erro de rede é erro.
 */
declare function listOpencodeSkillsAt(client: OpencodeSkillLister, directory: string, options?: {
    want?: readonly string[];
    wait?: (ms: number) => Promise<void>;
}): Promise<SkillListAt>;

export { type OpencodeSkillLister, SKILL_LIST_MAX_ATTEMPTS, SKILL_LIST_RETRY_MS, SKILL_LIST_STABLE_READS, type SkillListAt, listOpencodeSkillsAt };
