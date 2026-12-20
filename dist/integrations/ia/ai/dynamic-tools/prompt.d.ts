import type { DynamicDomain } from "./types";
/**
 * Bloco de prompt do modo sob demanda com ferramenta-proxy. Fica nas INSTRUÇÕES (estáveis durante a conversa): só
 * domínios, uma linha e a quantidade — nenhum schema e nenhum nome de ferramenta além das duas meta-ferramentas. A ordem
 * dos domínios vem de quem chama e precisa ser fixa (cache de prompt).
 */
export interface DynamicPromptOptions {
    domains: readonly DynamicDomain[];
    /** O que já está sempre disponível, em linguagem humana ("conta, empresas, documentação…"). */
    coreDescription: string;
    searchTool: string;
    executeTool: string;
}
export declare function dynamicToolsPromptBlock(options: DynamicPromptOptions): string;
