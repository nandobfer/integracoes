/** "Publicar nova versão": resumo do que muda, número da versão, resumo opcional e confirmação. */
export declare function PublishDialog({ open, onOpenChange, others }: {
    open: boolean;
    onOpenChange(open: boolean): void;
    others: string[];
}): import("react").JSX.Element;
/** "Descartar o rascunho": volta à versão vigente (com confirmação e a lista de quem está editando). */
export declare function DiscardDialog({ open, onOpenChange, others }: {
    open: boolean;
    onOpenChange(open: boolean): void;
    others: string[];
}): import("react").JSX.Element;
