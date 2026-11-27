import type { IntegrationId } from "../../../index";
interface ExplorerPaneProps {
    id: IntegrationId;
    integrationName: string;
    swaggerUrl: string;
    onBack: () => void;
}
/** Explorador da API, que substitui o formulário na coluna da esquerda. */
export declare function ExplorerPane({ id, integrationName, swaggerUrl, onBack }: ExplorerPaneProps): import("react").JSX.Element;
export {};
