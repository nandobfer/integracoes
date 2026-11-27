import type { IntegrationId } from "../../index";
interface IntegrationDebugDialogProps {
    integrationId: IntegrationId | null;
    onOpenChange: (open: boolean) => void;
}
/**
 * Barra: título à esquerda; "Tempo real" → Testar → Atualizar → Fechar à direita, no mesmo
 * alinhamento (modal compartilhado `DebugLogsDialog`). Sem Maximizar (só no formulário da integração).
 */
export declare function IntegrationDebugDialog({ integrationId, onOpenChange }: IntegrationDebugDialogProps): import("react").JSX.Element;
export {};
