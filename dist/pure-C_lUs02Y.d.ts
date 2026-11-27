interface AiCustomModel {
    id: string;
    label?: string;
    /** US$ por 1M de tokens de entrada (opcional). */
    inputUsdPerM?: number;
    /** US$ por 1M de tokens de saída (opcional). */
    outputUsdPerM?: number;
}
interface AiCustomProviderDto {
    slug: string;
    providerId: `custom-${string}`;
    integrationId: string;
    name: string;
    baseUrl: string;
    manualModels: AiCustomModel[];
    createdAt: string;
    updatedAt: string;
}

export type { AiCustomProviderDto as A };
