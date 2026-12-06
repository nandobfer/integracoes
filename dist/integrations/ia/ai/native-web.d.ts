import type { Tool } from "ai";
/**
 * Ferramentas nativas de web de cada provedor (busca e leitura de páginas), as oficiais da AI SDK. Não há tabela de
 * modelos: a ligação é só provedor → ferramenta. Quem decide na hora é o modelo — se a API recusar a ferramenta ou o
 * modelo não buscar, quem chama trata a tentativa como "sem busca nativa".
 *
 * O Vercel AI Gateway repassa a ferramenta do provedor de origem pelo prefixo do modelo (`google/`, `openai/`,
 * `anthropic/`); o suporte depende do Gateway e do modelo, e a recusa vira a mesma falha de qualquer outro provedor.
 */
export interface NativeWebTools {
    /** Busca na web executada pelo provedor; `null` quando o provedor não tem. */
    busca: Tool | null;
    /** Leitura de páginas (endereços no prompt) executada pelo provedor; `null` quando o provedor não tem. */
    leitura: Tool | null;
}
/** Família de ferramentas de um provedor do módulo `/ia` (ou do provedor de origem, no Gateway). */
export type NativeWebFamily = "google" | "openai" | "anthropic";
/** Família das ferramentas nativas do provedor/modelo, ou `null` quando o provedor não tem ferramenta de web. */
export declare function nativeWebFamily(provider: string, model: string): NativeWebFamily | null;
/**
 * Ferramentas nativas de web do provedor (as da AI SDK entram sob demanda: importá-las no topo pesa em todo módulo
 * que alcança a geração). O nome da ferramenta no `ToolSet` é livre; o provedor reconhece pelo id da ferramenta.
 */
export declare function nativeWebTools(provider: string, model: string): Promise<NativeWebTools>;
/** Página que o PROVEDOR comprovou ter lido (não o que o modelo escreveu); `texto` = o conteúdo literal, quando ele vem. */
export interface NativeReadEvidence {
    url: string;
    texto: string | null;
}
/**
 * Evidência da leitura nativa nos passos da geração (AI SDK): só o que o provedor devolveu como lido.
 * - Anthropic `web_fetch`: resultado da ferramenta executada pelo provedor (`web_fetch_result`), com a URL e, quando o
 *   documento é texto, o conteúdo literal da página;
 * - Gemini `url_context`: `urlContextMetadata` com o status de recuperação de cada URL (sem o texto).
 * Erro de leitura, status diferente de sucesso ou texto do modelo não contam.
 */
export declare function nativeReadEvidence(steps: readonly unknown[] | null | undefined): NativeReadEvidence[];
