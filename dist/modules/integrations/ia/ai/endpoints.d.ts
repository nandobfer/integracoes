/**
 * URLs oficiais das APIs dos provedores de IA (módulo PURO, sem SDK). Reexportadas pelos módulos de
 * cada provedor; o Engramind usa as mesmas para a URL implícita do provedor escolhido.
 */
declare const ANTHROPIC_API_URL = "https://api.anthropic.com/v1";
declare const DEEPSEEK_API_URL = "https://api.deepseek.com";
declare const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta";
declare const OPENAI_API_URL = "https://api.openai.com/v1";
/** Gateway do OpenCode Go (plano Go): cada família de API tem a sua base abaixo desta raiz. */
declare const OPENCODE_GO_BASE_URL = "https://opencode.ai/inference/go";
declare const OPENCODE_GO_API_URL = "https://opencode.ai/inference/go/openai/v1";
/** `User-Agent` próprio exigido pelo Go para clientes de terceiros (não o nome genérico da SDK). */
declare const OPENCODE_GO_USER_AGENT = "Opex (opencode-go; +https://github.com/nandobfer/opex)";
/** API do Console do OpenCode (status da assinatura Go e consumo por dia/modelo), com a mesma chave `oc_sk_`. */
declare const OPENCODE_CONSOLE_API_URL = "https://opencode.ai/console/api";
/** Provider API do Command Code (OPE-190): Chat Completions, Responses e Messages abaixo desta base. */
declare const COMMAND_CODE_API_URL = "https://api.commandcode.ai/provider/v1";
/** API da CLI do Command Code (`/alpha/*`, não documentada): conta, créditos, assinatura e totais de uso. */
declare const COMMAND_CODE_ALPHA_URL = "https://api.commandcode.ai/alpha";
declare const COMMAND_CODE_USER_AGENT = "Opex (command-code; +https://github.com/nandobfer/opex)";

export { ANTHROPIC_API_URL, COMMAND_CODE_ALPHA_URL, COMMAND_CODE_API_URL, COMMAND_CODE_USER_AGENT, DEEPSEEK_API_URL, GEMINI_API_URL, OPENAI_API_URL, OPENCODE_CONSOLE_API_URL, OPENCODE_GO_API_URL, OPENCODE_GO_BASE_URL, OPENCODE_GO_USER_AGENT };
