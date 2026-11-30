/** "Ver" do histórico: a versão publicada na prévia (somente leitura), com "Restaurar no rascunho" para quem edita. */
export declare function VersionDialog({ versao, onClose, onRestore, restoring }: {
    versao: number | null;
    onClose(): void;
    onRestore?: (versao: number) => void;
    restoring: number | null;
}): import("react").JSX.Element;
