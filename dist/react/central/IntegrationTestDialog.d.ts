import type { IntegrationId } from "../../index";
import type { IntegrationTestEvent } from "../../core/dto";
interface IntegrationTestDialogProps {
    integrationId: IntegrationId | null;
    onOpenChange: (open: boolean) => void;
}
/** Linha de terminal para um evento do stream do teste. */
export declare function formatTestEvent(integrationId: IntegrationId, event: IntegrationTestEvent, name?: string): string;
export declare function IntegrationTestDialog({ integrationId, onOpenChange }: IntegrationTestDialogProps): import("react").JSX.Element;
export {};
