// src/integrations/ia/ai/key-rotation.ts
var KEY_FAILURE_STATUSES = [401, 402, 403, 429];
function isKeyFailureStatus(status) {
  return KEY_FAILURE_STATUSES.includes(status);
}
function rotateFrom(list, cursor) {
  if (list.length === 0) return [];
  const start = (cursor % list.length + list.length) % list.length;
  return [...list.slice(start), ...list.slice(0, start)];
}
function keyFailureReason(status) {
  if (status === 401 || status === 403) return "chave recusada";
  if (status === 402) return "sem saldo ou cota";
  if (status === 429) return "limite ou cota";
  return "falha";
}
function keyFailuresMessage(label, failures) {
  const list = failures.map((failure) => `\u201C${failure.name}\u201D (HTTP ${failure.status}, ${keyFailureReason(failure.status)})`).join(", ");
  return `Todas as chaves em uso do ${label} falharam: ${list}.`;
}

export { KEY_FAILURE_STATUSES, isKeyFailureStatus, keyFailureReason, keyFailuresMessage, rotateFrom };
