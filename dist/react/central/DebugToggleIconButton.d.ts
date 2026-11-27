/** Botão de debug do título (integrações e plugins): abre/fecha a coluna de logs. */
export declare function DebugToggleIconButton({ visible, open, onToggle, panelId, className }: {
    visible?: boolean;
    open: boolean;
    onToggle: () => void;
    panelId: string;
    className?: string;
}): import("react").JSX.Element;
