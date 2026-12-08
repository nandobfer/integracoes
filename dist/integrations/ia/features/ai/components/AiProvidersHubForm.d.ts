import type { IntegrationEditorFormProps } from "../../../../../react/adapter";
/**
 * Página "Provedores de IA" (OPE-230): a lista dos provedores fixos e customizados (status, teste, página de cada um)
 * e "Adicionar provedor customizado". Sem campos próprios: cada provedor se configura na própria página. Com integrações
 * hospedadas nela (OPE-263: "Cotação do dólar" e "Preços de modelos", `aiCostIntegrations({ inProvidersHub: true })`),
 * a página ganha abas: "Provedores" (padrão) e uma aba por integração hospedada, com os campos, o teste e os logs dela.
 */
export declare function AiProvidersHubForm({ def, data }: IntegrationEditorFormProps): import("react").JSX.Element;
