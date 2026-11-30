/**
 * Rascunho de card (0.9.0): um card com rascunho próprio (ex.: a lista de Planos) entra no mesmo rodapé
 * "Desfazer"/"Salvar" da página da integração. O `EditorForm` padrão hospeda; editores do app usam
 * `useSectionDraftHost` + `SectionDraftContext`.
 */
/** Estado de um card com rascunho próprio que o rodapé único da página grava e desfaz. */
export interface SectionDraftState {
    dirty: boolean;
    pending: boolean;
}
export interface SectionDraftActions {
    /** Grava o rascunho do card; `true` se gravou. */
    save: () => Promise<boolean>;
    undo: () => void;
}
interface SectionDraftContextValue {
    report: (state: SectionDraftState) => void;
    register: (actions: SectionDraftActions | null) => void;
}
export declare const SectionDraftContext: import("react").Context<SectionDraftContextValue | null>;
/**
 * Lado da página: junta o rascunho da integração (Geral) com o do card registrado. "Alterado" vale se qualquer um
 * mudou; Salvar grava primeiro o Geral (se mudou) e depois o card (se mudou), parando no primeiro erro; Desfazer
 * restaura os dois; o carregando vale enquanto qualquer um grava.
 */
export declare function useSectionDraftHost(page: {
    dirty: boolean;
    pending: boolean;
    onSave: () => Promise<boolean>;
    onUndo: () => void;
}): {
    context: SectionDraftContextValue;
    dirty: boolean;
    pending: boolean;
    saveAll: () => Promise<boolean>;
    undoAll: () => void;
};
/**
 * Liga o rascunho de um card ao rodapé "Desfazer"/"Salvar" da página da integração: a página fica com um só
 * par de botões, que grava e desfaz também o card. Fora da página (sem provedor), não faz nada.
 */
export declare function useSectionDraft({ dirty, pending, save, undo }: SectionDraftState & SectionDraftActions): void;
export {};
