import type { ReactNode } from "react";
/**
 * Modal de logs de debug (integrações e outras fontes do app). O X absoluto do `DialogContent` do core (sempre o
 * último filho) é ocultado; o Fechar próprio entra na barra do terminal via `DialogClose`. Esc: com
 * texto na busca, limpa a busca; senão, fecha.
 */
export declare function DebugLogsDialog({ openKey, onOpenChange, children }: {
    openKey: string | null;
    onOpenChange: (open: boolean) => void;
    children: ReactNode;
}): import("react").JSX.Element;
