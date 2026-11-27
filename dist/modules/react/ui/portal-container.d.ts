import * as React from 'react';
import { ReactNode } from 'react';

declare function PortalContainerProvider({ container, children }: {
    container: HTMLElement | null;
    children: ReactNode;
}): React.JSX.Element;
/** Contêiner atual dos portais (`undefined` = o padrão do Radix, o `document.body`). */
declare function usePortalContainer(): HTMLElement | undefined;

export { PortalContainerProvider, usePortalContainer };
