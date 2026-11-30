import type { AiCustomProviderId } from "../../../../ai/providers";
/**
 * Cadastro de um provedor customizado na aba Configuração: URL base e modelos manuais, com Editar e
 * Excluir. A confirmação lista onde o provedor é usado e permite excluir mesmo assim (decisão D4 da OPE-230): as
 * configurações guardam o valor e mostram "Provedor removido" até serem trocadas. O histórico de consumo continua.
 */
export declare function CustomProviderCard({ providerId }: {
    providerId: AiCustomProviderId;
}): import("react").JSX.Element | null;
