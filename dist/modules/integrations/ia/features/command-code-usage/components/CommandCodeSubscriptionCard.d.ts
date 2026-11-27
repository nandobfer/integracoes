import type { UsageQuery } from "../../ai/provider-usage";
/**
 * Consumo da assinatura Command Code (OPE-190), lido da API da CLI com a chave do filtro: % do mês, renovação, as
 * janelas de 5h e semanal, o mensal derivado e o gráfico com a previsão. O dinheiro aparece só discreto. Atualiza
 * pelo evento da rotina; o botão relê na hora.
 */
export declare function CommandCodeSubscriptionCard({ query }: {
    query: UsageQuery | null;
}): import("react").JSX.Element;
