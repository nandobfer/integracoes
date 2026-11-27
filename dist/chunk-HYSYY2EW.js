// src/integrations/ia/ai/command-code-errors.ts
function commandCodeStatusMessage(status, options = {}) {
  if (status === 401) return "O Command Code recusou a chave (HTTP 401): confira a chave em Integra\xE7\xF5es \u203A Intelig\xEAncia Artificial \u203A Command Code";
  if (status === 402) return "Sem cr\xE9ditos no Command Code (HTTP 402): adicione cr\xE9ditos ou confira o plano no Studio";
  if (status === 403 && options.upgradeRequired) return "O plano do Command Code n\xE3o tem acesso \xE0 API (HTTP 403, upgrade_required): o plano Go n\xE3o usa a Provider API; troque para GOAT, Pro, Max, Team ou Provider";
  if (status === 403) return "O Command Code negou acesso ao modelo (HTTP 403): o modelo pode exigir um plano superior; escolha outro modelo ou use cr\xE9ditos pay-as-you-go";
  if (status === 429) return "Limite de uso do Command Code atingido (HTTP 429): aguarde a janela de 5 horas ou semanal, ou adicione cr\xE9ditos extras (/extra)";
  return null;
}
function isCommandCodeUpgradeRequired(body) {
  return /upgrade_required/i.test(body);
}

export { commandCodeStatusMessage, isCommandCodeUpgradeRequired };
