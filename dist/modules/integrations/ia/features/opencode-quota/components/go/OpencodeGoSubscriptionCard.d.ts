import type { UsageQuery } from "../../../ai/provider-usage";
/**
 * Consumo da assinatura OpenCode Go (OPE-167), lido do Console com a chave do filtro: % do mês, renovação,
 * as três janelas e o gráfico com a previsão. Só percentual (o medidor não é dinheiro); o único valor em
 * US$ é o gasto real do ciclo, discreto. Atualiza pelo evento da rotina; o botão relê na hora.
 */
export declare function OpencodeGoSubscriptionCard({ query }: {
    query: UsageQuery | null;
}): import("react").JSX.Element;
