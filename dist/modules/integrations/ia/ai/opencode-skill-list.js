import { toOpencodeSkill, matchOpencodeSkill } from '../../../../chunk-LSX6M6FI.js';

// src/integrations/ia/ai/opencode-skill-list.ts
var SKILL_LIST_RETRY_MS = 300;
var SKILL_LIST_MAX_ATTEMPTS = 14;
var SKILL_LIST_STABLE_READS = 4;
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function listOpencodeSkillsAt(client, directory, options = {}) {
  const want = (options.want ?? []).filter((item) => item.trim());
  const wait = options.wait ?? sleep;
  let last = { skills: [], directory, attempts: 0 };
  let previous = null;
  let sameReads = 0;
  for (let attempt = 1; attempt <= SKILL_LIST_MAX_ATTEMPTS; attempt++) {
    const result = await client.skill.list({ location: { directory } });
    const skills = (result.data ?? []).map(toOpencodeSkill);
    last = { skills, directory: result.location?.directory || directory, attempts: attempt };
    if (!want.length || want.every((item) => matchOpencodeSkill(item, skills))) return last;
    const signature = skills.map((skill) => skill.id).join("\n");
    sameReads = skills.length && signature === previous ? sameReads + 1 : 1;
    previous = signature;
    if (skills.length && sameReads >= SKILL_LIST_STABLE_READS) return last;
    if (attempt < SKILL_LIST_MAX_ATTEMPTS) await wait(SKILL_LIST_RETRY_MS);
  }
  return last;
}

export { SKILL_LIST_MAX_ATTEMPTS, SKILL_LIST_RETRY_MS, SKILL_LIST_STABLE_READS, listOpencodeSkillsAt };
