/**
 * Lista das integrações. Cada linha é um card clicável (o próprio link navega para a página da
 * integração), com os botões "Testar conexão" e "Logs de debug" fora do link. Mesmo desenho do card
 * dos provedores de IA (`AiProvidersTab`). Na lista principal, o cartão de filtros (busca, origem, situação e
 * configuração, na URL) recorta o que o servidor já liberou; a lista das filhas (`parentId`) fica sem filtros.
 */
export declare function IntegrationList({ parentId }?: {
    parentId?: string;
}): import("react").JSX.Element;
