// src/integrations/ia/features/opencode-quota/constants.ts
var OPENCODE_QUOTA_UPDATED_EVENT = "opencode-quota-updated";
var OPENCODE_QUOTA_QUERY_KEY = "opencode-quota";
var QUOTA_RPC_ID = "slkiser.opencode-quota";
var QUOTA_RPC_METHOD = "refresh";
var OPENCODE_QUOTA_RPC_TIMEOUT_MS = 6e4;
var QUOTA_REFRESH_REASONS = ["poll", "manual"];
var DEFAULT_QUOTA_BUTTON_REASON = "manual";
var QUOTA_ERROR_MESSAGES = {
  not_configured: "Provedor n\xE3o configurado no OpenCode",
  login_expired: "Login expirado: entre de novo no provedor pelo OpenCode",
  no_plan: "A conta n\xE3o tem plano com quota",
  rate_limited: "Limite de consultas atingido",
  timeout: "O provedor demorou demais para responder",
  network: "Falha de rede ao consultar o provedor",
  provider_error: "O provedor respondeu com erro",
  bad_response: "Resposta do provedor n\xE3o reconhecida",
  no_data: "O provedor n\xE3o informou a quota",
  local_tool: "Falha no programa local do provedor",
  internal: "Erro interno do opencode-quota"
};
var QUOTA_RPC_MESSAGES = {
  unavailable: "O plugin opencode-quota n\xE3o respondeu no OpenCode: instale ou atualize o @slkiser/opencode-quota 6.x e reinicie o opencode serve.",
  unauthorized: "O OpenCode recusou a senha do servidor (HTTP 401): confira a senha na integra\xE7\xE3o OpenCode.",
  timeout: "O opencode-quota n\xE3o respondeu em 60 s.",
  network: "N\xE3o foi poss\xEDvel falar com o OpenCode",
  internal: "O opencode-quota falhou ao calcular a quota"
};
var OPENCODE_QUOTA_STALE_MS = 30 * 6e4;
var OPENCODE_SETTINGS_HREF = "/integracoes/ia/opencode";
var OPENCODE_QUOTA_PANEL_KEY = "opex:opencode-quota-panel:v1";
var QUOTA_PROVIDER_NAMES = {
  anthropic: "Anthropic",
  openai: "OpenAI",
  "opencode-go": "OpenCode Go",
  opencode: "OpenCode Zen",
  copilot: "GitHub Copilot",
  openrouter: "OpenRouter",
  cursor: "Cursor",
  "google-agy": "Google AGY",
  "google-gemini-cli": "Gemini CLI",
  deepseek: "DeepSeek",
  xai: "xAI",
  "ollama-cloud": "Ollama Cloud",
  "quota-providers": "Personalizados"
};

export { DEFAULT_QUOTA_BUTTON_REASON, OPENCODE_QUOTA_PANEL_KEY, OPENCODE_QUOTA_QUERY_KEY, OPENCODE_QUOTA_RPC_TIMEOUT_MS, OPENCODE_QUOTA_STALE_MS, OPENCODE_QUOTA_UPDATED_EVENT, OPENCODE_SETTINGS_HREF, QUOTA_ERROR_MESSAGES, QUOTA_PROVIDER_NAMES, QUOTA_REFRESH_REASONS, QUOTA_RPC_ID, QUOTA_RPC_MESSAGES, QUOTA_RPC_METHOD };
