export { USAGE_CRITICAL_PERCENT as QUOTA_CRITICAL_PERCENT, USAGE_WARNING_PERCENT as QUOTA_WARNING_PERCENT } from '../../../../core/usage-level.js';

/** Quota do OpenCode pedida ao plugin `opencode-quota` pelo RPC (`aicontext/modules/opencode-quota.md`). */
/** Evento em `private-app` quando a quota lida muda (payload: `{ checkedAt }`). */
declare const OPENCODE_QUOTA_UPDATED_EVENT = "opencode-quota-updated";
declare const OPENCODE_QUOTA_QUERY_KEY = "opencode-quota";
/** RPC do plugin no `opencode serve` (o mesmo canal do TUI). */
declare const QUOTA_RPC_ID = "slkiser.opencode-quota";
declare const QUOTA_RPC_METHOD = "refresh";
declare const OPENCODE_QUOTA_RPC_TIMEOUT_MS = 60000;
/**
 * Motivo do `refresh`: `poll` respeita o intervalo, o backoff e o `retryAtMs` do plugin; `manual`
 * consulta todos os provedores na hora. (`turn` existe no plugin, mas o Opex não usa.)
 */
declare const QUOTA_REFRESH_REASONS: readonly ["poll", "manual"];
type QuotaRefreshReason = (typeof QUOTA_REFRESH_REASONS)[number];
declare const DEFAULT_QUOTA_BUTTON_REASON: QuotaRefreshReason;
/** Erro do provedor (código do plugin) → texto em pt-BR. `rate_limited` ganha "tente após HH:mm". */
declare const QUOTA_ERROR_MESSAGES: Readonly<Record<string, string>>;
/** Falhas do RPC → mensagem do painel. */
declare const QUOTA_RPC_MESSAGES: {
    readonly unavailable: "O plugin opencode-quota não respondeu no OpenCode: instale ou atualize o @slkiser/opencode-quota 6.x e reinicie o opencode serve.";
    readonly unauthorized: "O OpenCode recusou a senha do servidor (HTTP 401): confira a senha na integração OpenCode.";
    readonly timeout: "O opencode-quota não respondeu em 60 s.";
    readonly network: "Não foi possível falar com o OpenCode";
    readonly internal: "O opencode-quota falhou ao calcular a quota";
};
/** Sem nenhum provedor consultado há mais que isso, o painel avisa "Desatualizado". */
declare const OPENCODE_QUOTA_STALE_MS: number;

/** Atalho de configuração do painel: página do OpenCode no host (Integrações › Inteligência Artificial). */
declare const OPENCODE_SETTINGS_HREF = "/integracoes/ia/opencode";
/** Preferência do painel (recolhido/expandido) no navegador. */
declare const OPENCODE_QUOTA_PANEL_KEY = "opex:opencode-quota-panel:v1";
/** Nomes legíveis dos provedores mais comuns; os demais usam o `label` do plugin. */
declare const QUOTA_PROVIDER_NAMES: Readonly<Record<string, string>>;

export { DEFAULT_QUOTA_BUTTON_REASON, OPENCODE_QUOTA_PANEL_KEY, OPENCODE_QUOTA_QUERY_KEY, OPENCODE_QUOTA_RPC_TIMEOUT_MS, OPENCODE_QUOTA_STALE_MS, OPENCODE_QUOTA_UPDATED_EVENT, OPENCODE_SETTINGS_HREF, QUOTA_ERROR_MESSAGES, QUOTA_PROVIDER_NAMES, QUOTA_REFRESH_REASONS, QUOTA_RPC_ID, QUOTA_RPC_MESSAGES, QUOTA_RPC_METHOD, type QuotaRefreshReason };
