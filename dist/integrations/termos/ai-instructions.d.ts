/**
 * Instruções do Redator de termos (módulo PURO, fonte ÚNICA, versionada em código): o agente da tela usa
 * `legalAiInstructions()` e o guia do MCP (`termos_guia_da_entrevista`) devolve o mesmo texto, os mesmos temas e os
 * mesmos schemas. Mudou o texto? Suba `LEGAL_AI_INSTRUCTIONS_VERSION` (gravada em cada sessão).
 */
export declare const LEGAL_AI_INSTRUCTIONS_VERSION = 1;
/** Papel, tom, limites e o roteiro da entrevista (comum ao agente da tela e ao guia do MCP). */
export declare function legalAiInstructions(): string;
/** Formato da resposta de cada turno do agente da tela (acrescentado às instruções). */
export declare function legalAiAnswerFormat(): string;
/** Guia da entrevista para uma IA externa (MCP): o MESMO texto do agente, os temas e os contratos. */
export declare function legalAiGuide(): {
    versaoInstrucoes: number;
    instrucoes: string;
    comoUsarPeloMcp: string[];
    temas: {
        tema: "contas" | "site" | "controlador" | "dados" | "finalidades" | "base-legal" | "cookies" | "cookies-terceiros" | "compartilhamento" | "transferencia-internacional" | "retencao" | "direitos" | "encarregado" | "contato" | "seguranca" | "menores" | "alteracoes" | "foro" | "outros";
        nome: string;
    }[];
    naoSei: {
        readonly id: "nao-sei";
        readonly rotulo: "Não sei";
        readonly descricao: "Fica como pendência no resumo";
    };
    maximoDePerguntas: number;
    contratos: {
        pergunta: Record<string, unknown>;
        resposta: Record<string, unknown>;
        proposta: Record<string, unknown>;
    };
};
