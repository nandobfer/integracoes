import type { DynamicSearchHit, DynamicToolEntry } from "./types";
export interface SearchToolsQuery {
    consulta: string;
    /** Restringe a um domínio; domínio que não está nas entradas devolve lista vazia (sem erro). */
    dominio?: string | null;
    /** Domínio que sobe na ordem dos resultados (ex.: o da tela aberta). */
    preferirDominio?: string | null;
    limite: number;
}
export declare function searchTools(entries: readonly DynamicToolEntry[], query: SearchToolsQuery): DynamicSearchHit[];
/** Resumo de uma linha a partir de uma descrição longa: a primeira frase, até `max` caracteres. */
export declare function oneLineSummary(description: string, max?: number): string;
