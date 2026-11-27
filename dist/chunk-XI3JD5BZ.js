// src/integrations/ia/ai/opencode-go-errors.ts
function isOpencodeGoFreeModelId(modelId) {
  return typeof modelId === "string" && /-free$/i.test(modelId.trim());
}
function opencodeGoStatusMessage(status, modelId) {
  if (status === 401) return "O OpenCode Go recusou a chave (HTTP 401): confira a chave oc_sk_\u2026 em Integra\xE7\xF5es \u203A Intelig\xEAncia Artificial \u203A OpenCode Go";
  if (status === 403 && isOpencodeGoFreeModelId(modelId))
    return `O OpenCode Go recusou o modelo gratuito ${modelId.trim()} (HTTP 403): modelos gratuitos (*-free) podem funcionar s\xF3 dentro do OpenCode; escolha um modelo pago do plano Go`;
  if (status === 403) return "O OpenCode Go negou acesso ao modelo (HTTP 403): confira o plano e, para DeepSeek V4.1 Flash e V4 Pro, habilite a regi\xE3o Global em Settings \u203A Privacy do OpenCode";
  if (status === 429) return "Limite do plano OpenCode Go atingido (HTTP 429): aguarde a janela de 5 horas, semanal ou mensal, ou habilite o Extra Usage no OpenCode";
  return null;
}

export { isOpencodeGoFreeModelId, opencodeGoStatusMessage };
