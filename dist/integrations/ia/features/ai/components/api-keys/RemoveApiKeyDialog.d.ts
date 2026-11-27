import type { AiApiKeyDto, AiApiKeyProviderId } from "../../api-keys";
/** Texto da confirmação: a principal (só removível quando é a única) deixa o provedor "Não configurado"; outra em uso sai do rodízio. */
export declare function removeApiKeyMessage(apiKey: AiApiKeyDto, providerName: string): string;
export declare function RemoveApiKeyDialog({ provider, providerName, apiKey, open, onOpenChange }: {
    provider: AiApiKeyProviderId;
    providerName: string;
    apiKey: AiApiKeyDto;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}): import("react").JSX.Element;
