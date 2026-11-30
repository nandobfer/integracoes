/**
 * URLs oficiais das APIs dos provedores de IA (módulo PURO, sem SDK). Reexportadas pelos módulos de
 * cada provedor; o Engramind usa as mesmas para a URL implícita do provedor escolhido.
 */
export declare const ANTHROPIC_API_URL = "https://api.anthropic.com/v1";
export declare const DEEPSEEK_API_URL = "https://api.deepseek.com";
export declare const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta";
export declare const OPENAI_API_URL = "https://api.openai.com/v1";
/** Gateway do OpenCode Go (plano Go): cada família de API tem a sua base abaixo desta raiz. */
export declare const OPENCODE_GO_BASE_URL = "https://opencode.ai/inference/go";
export declare const OPENCODE_GO_API_URL = "https://opencode.ai/inference/go/openai/v1";
/** API do Console do OpenCode (status da assinatura Go e consumo por dia/modelo), com a mesma chave `oc_sk_`. */
export declare const OPENCODE_CONSOLE_API_URL = "https://opencode.ai/console/api";
/** Provider API do Command Code (OPE-190): Chat Completions, Responses e Messages abaixo desta base. */
export declare const COMMAND_CODE_API_URL = "https://api.commandcode.ai/provider/v1";
/** API da CLI do Command Code (`/alpha/*`, não documentada): conta, créditos, assinatura e totais de uso. */
export declare const COMMAND_CODE_ALPHA_URL = "https://api.commandcode.ai/alpha";
/** Vercel AI Gateway (OPE-230): catálogo público em `/v1/models` e saldo da conta em `/v1/credits`. */
export declare const VERCEL_GATEWAY_BASE_URL = "https://ai-gateway.vercel.sh";
export declare const VERCEL_GATEWAY_MODELS_URL = "https://ai-gateway.vercel.sh/v1/models";
export declare const VERCEL_GATEWAY_CREDITS_URL = "https://ai-gateway.vercel.sh/v1/credits";
/**
 * `User-Agent` próprio exigido pelo OpenCode Go e pelo Command Code para clientes de terceiros (não o
 * nome genérico da SDK). Vem da identidade do app em `configureIa({ userAgent })`.
 */
export declare const opencodeGoUserAgent: () => string;
export declare const commandCodeUserAgent: () => string;
