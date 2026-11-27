import type { AiApiKeyProviderId } from "../api-keys";
/**
 * Filtro "Chave de API" dos painéis de consumo (OPE-155), na URL (`usageKey`, padrão Todas). Um id
 * que não existe mais no provedor volta para "Todas". Sem chaveiro (`null`), vale sempre "Todas".
 */
export declare function useUsageKeyFilter(provider: AiApiKeyProviderId | null): {
    value: string;
    options: import("../usage-key-filter").UsageKeyOption[];
    setValue: (usageKey: string) => void;
    reset: () => void;
};
