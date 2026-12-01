import { type LandingDocument } from "./definition";
/**
 * Resumo do que muda do documento vigente para o rascunho (módulo PURO): base da confirmação de publicar
 * ("3 seções alteradas, 1 elemento novo, 2 slots") e da auditoria.
 */
export interface LandingDiff {
    secoesNovas: number;
    secoesRemovidas: number;
    secoesAlteradas: number;
    blocosNovos: number;
    blocosRemovidos: number;
    blocosAlterados: number;
    ordemAlterada: boolean;
    seoAlterado: boolean;
    /** Animações da página (chave geral e rolagem suave) alteradas. */
    movimentoAlterado: boolean;
    /** Slots de código no rascunho. */
    slots: number;
    /** Ids das seções e dos blocos alterados (destaque na prévia). */
    alterados: string[];
}
/** JSON com as chaves em ordem: a ordem das chaves (schema × criação) não conta como mudança. */
export declare function stableStringify(value: unknown): string;
export declare function diffLandingDocuments(current: LandingDocument, draft: LandingDocument): LandingDiff;
/** "3 seções alteradas, 1 elemento novo, 2 slots" (sem mudança: "Sem alterações"). */
export declare function formatLandingDiff(diff: LandingDiff): string;
export declare const hasLandingChanges: (diff: LandingDiff) => boolean;
