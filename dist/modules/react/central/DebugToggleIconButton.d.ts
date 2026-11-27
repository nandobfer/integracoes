import * as React from 'react';

/** Botão de debug do título (integrações e plugins): abre/fecha a coluna de logs. */
declare function DebugToggleIconButton({ visible, open, onToggle, panelId, className }: {
    visible?: boolean;
    open: boolean;
    onToggle: () => void;
    panelId: string;
    className?: string;
}): React.JSX.Element;

export { DebugToggleIconButton };
