interface DetailActionsProps {
    dirty: boolean;
    pending: boolean;
    onUndo: () => void;
}
/** Rodapé do formulário: desfazer e salvar. */
export declare function DetailActions({ dirty, pending, onUndo }: DetailActionsProps): import("react").JSX.Element;
export {};
