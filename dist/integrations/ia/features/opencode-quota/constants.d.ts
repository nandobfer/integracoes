/** Quota do OpenCode pedida ao plugin `opencode-quota` pelo RPC (`aicontext/modules/opencode-quota.md`). */
/** Evento em `private-app` quando a quota lida muda (payload: `{ checkedAt }`). */
export declare const OPENCODE_QUOTA_UPDATED_EVENT = "opencode-quota-updated";
export declare const OPENCODE_QUOTA_QUERY_KEY = "opencode-quota";
/** RPC do plugin no `opencode serve` (o mesmo canal do TUI). */
export declare const QUOTA_RPC_ID = "slkiser.opencode-quota";
export declare const QUOTA_RPC_METHOD = "refresh";
export declare const OPENCODE_QUOTA_RPC_TIMEOUT_MS = 60000;
/**
 * Motivo do `refresh`: `poll` respeita o intervalo, o backoff e o `retryAtMs` do plugin; `manual`
 * consulta todos os provedores na hora. (`turn` existe no plugin, mas o Opex não usa.)
 */
export declare const QUOTA_REFRESH_REASONS: readonly ["poll", "manual"];
export type QuotaRefreshReason = (typeof QUOTA_REFRESH_REASONS)[number];
export declare const DEFAULT_QUOTA_BUTTON_REASON: QuotaRefreshReason;
/** Erro do provedor (código do plugin) → texto em pt-BR. `rate_limited` ganha "tente após HH:mm". */
export declare const QUOTA_ERROR_MESSAGES: Readonly<Record<string, string>>;
/** Falhas do RPC → mensagem do painel. */
export declare const QUOTA_RPC_MESSAGES: {
    readonly unavailable: "O plugin opencode-quota não respondeu no OpenCode: instale ou atualize o @slkiser/opencode-quota 6.x e reinicie o opencode serve.";
    readonly unauthorized: "O OpenCode recusou a senha do servidor (HTTP 401): confira a senha na integração OpenCode.";
    readonly timeout: "O opencode-quota não respondeu em 60 s.";
    readonly network: "Não foi possível falar com o OpenCode";
    readonly internal: "O opencode-quota falhou ao calcular a quota";
};
/** Sem nenhum provedor consultado há mais que isso, o painel avisa "Desatualizado". */
export declare const OPENCODE_QUOTA_STALE_MS: number;
/** Faixas de cor pelo percentual usado (as mesmas de todas as barras de consumo). */
export { USAGE_CRITICAL_PERCENT as QUOTA_CRITICAL_PERCENT, USAGE_WARNING_PERCENT as QUOTA_WARNING_PERCENT } from "../../../../core/usage-level";
/** Atalho de configuração do painel: página do OpenCode no host (Integrações › Provedores de IA). */
export declare const OPENCODE_SETTINGS_HREF = "/integracoes/provedores-ia/opencode";
/** Preferência do painel (recolhido/expandido) no navegador. */
export declare const OPENCODE_QUOTA_PANEL_KEY = "opex:opencode-quota-panel:v1";
/** Nomes legíveis dos provedores mais comuns; os demais usam o `label` do plugin. */
export declare const QUOTA_PROVIDER_NAMES: Readonly<Record<string, string>>;
