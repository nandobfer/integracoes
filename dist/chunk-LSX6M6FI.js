// src/integrations/ia/ai/opencode-skills.ts
function toOpencodeSkill(raw) {
  return { id: raw.id, name: raw.name || raw.id, description: raw.description?.trim() || null, path: raw.path ?? "", empty: !raw.content?.trim() };
}
function normalizeSkillKey(value) {
  const key = value.trim().toLowerCase();
  const parts = key.split(/[/:]/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : key;
}
function matchOpencodeSkill(wanted, skills) {
  if (!wanted?.trim()) return null;
  const exactId = skills.find((skill) => skill.id === wanted);
  if (exactId) return exactId;
  const exactName = skills.filter((skill) => skill.name === wanted);
  if (exactName.length === 1) return exactName[0];
  const key = normalizeSkillKey(wanted);
  const loose = skills.filter((skill) => normalizeSkillKey(skill.id) === key || normalizeSkillKey(skill.name) === key);
  return loose.length === 1 ? loose[0] : null;
}

export { matchOpencodeSkill, normalizeSkillKey, toOpencodeSkill };
