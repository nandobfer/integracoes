import * as React from 'react';
import { ReactNode } from 'react';

/**
 * Modal de logs de debug (integrações e plugins). O X absoluto do `DialogContent` do core (sempre o
 * último filho) é ocultado; o Fechar próprio entra na barra do terminal via `DialogClose`. Esc: com
 * texto na busca, limpa a busca; senão, fecha.
 */
declare function DebugLogsDialog({ openKey, onOpenChange, children }: {
    openKey: string | null;
    onOpenChange: (open: boolean) => void;
    children: ReactNode;
}): React.JSX.Element;

export { DebugLogsDialog };
