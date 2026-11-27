import * as React from 'react';

interface DetailActionsProps {
    dirty: boolean;
    pending: boolean;
    onUndo: () => void;
}
/** Rodapé do formulário: desfazer e salvar. */
declare function DetailActions({ dirty, pending, onUndo }: DetailActionsProps): React.JSX.Element;

export { DetailActions };
