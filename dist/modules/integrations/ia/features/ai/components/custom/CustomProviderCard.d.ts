import type { AiCustomProviderId } from "../../../../ai/providers";
/**
 * Cadastro de um provedor customizado na aba Configuração: URL base e modelos manuais, com Editar e
 * Excluir (pede confirmação; o histórico de consumo continua no painel).
 */
export declare function CustomProviderCard({ providerId }: {
    providerId: AiCustomProviderId;
}): import("react").JSX.Element | null;
