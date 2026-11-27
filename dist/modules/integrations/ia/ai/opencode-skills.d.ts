import { AiSkillDto } from './providers.js';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/** Skill como vem do servidor OpenCode (`GET /api/skill`, `client.skill.list`). */
interface OpencodeSkillRaw {
    id: string;
    name?: string;
    description?: string;
    path?: string;
    content?: string;
}
/** Converte a skill do OpenCode no DTO do Opex (módulo puro): o conteúdo não sai do servidor. */
declare function toOpencodeSkill(raw: OpencodeSkillRaw): AiSkillDto;
/** Chave de comparação de uma skill: sem espaços nas pontas, minúsculas e só o último segmento de um id qualificado (`a/b`, `a:b`). */
declare function normalizeSkillKey(value: string): string;
/**
 * Casa a skill escolhida (id salvo ou nome) com a lista do OpenCode (módulo puro). Ordem: `id` exato,
 * `name` exato e, por fim, `id`/`name` normalizados (`normalizeSkillKey`). Mais de um candidato no
 * passo normalizado não casa nada, para nunca ativar a skill errada.
 */
declare function matchOpencodeSkill<T extends {
    id: string;
    name: string;
}>(wanted: string | null | undefined, skills: readonly T[]): T | null;

export { type OpencodeSkillRaw, matchOpencodeSkill, normalizeSkillKey, toOpencodeSkill };
