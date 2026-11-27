import { type ReactNode } from "react";
export declare function PortalContainerProvider({ container, children }: {
    container: HTMLElement | null;
    children: ReactNode;
}): import("react").JSX.Element;
/** Contêiner atual dos portais (`undefined` = o padrão do Radix, o `document.body`). */
export declare function usePortalContainer(): HTMLElement | undefined;
