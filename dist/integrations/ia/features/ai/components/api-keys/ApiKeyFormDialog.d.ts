import { type AiApiKeyDto, type AiApiKeyProviderId } from "../../api-keys";
interface ApiKeyFormDialogProps {
    provider: AiApiKeyProviderId;
    providerName: string;
    /** `null` = nova chave; uma chave = substituir o segredo dela. */
    target: AiApiKeyDto | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}
/**
 * Nova chave (nome + segredo) ou "Substituir segredo" (só o segredo, mantendo nome, id e o consumo
 * agrupado). Sem `<form>`: o diálogo é filho do formulário da página no React (eventos atravessam o
 * portal), então o envio é por botão `type="button"`.
 */
export declare function ApiKeyFormDialog({ provider, providerName, target, open, onOpenChange }: ApiKeyFormDialogProps): import("react").JSX.Element;
export {};
