interface DetailActionsProps {
    dirty: boolean;
    pending: boolean;
    onUndo: () => void;
}
/** Leiaute do rodapé (o skeleton reaproveita para reservar o mesmo espaço). */
export declare const DETAIL_ACTIONS_CLASS = "flex justify-end gap-2 border-t border-gray-200 pt-6 dark:border-gray-700";
/** Rodapé do formulário: desfazer e salvar. */
export declare function DetailActions({ dirty, pending, onUndo }: DetailActionsProps): import("react").JSX.Element;
export {};
